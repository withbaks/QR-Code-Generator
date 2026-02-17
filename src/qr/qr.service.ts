import { Injectable, BadRequestException } from '@nestjs/common';
import QRCode from 'qrcode';
import sharp from 'sharp';
import {
  GenerateQrDto,
  EmailPayload,
  SmsPayload,
  WifiPayload,
  VCardPayload,
  EventPayload,
  GeoPayload,
  GradientOptions,
  EyeColorOptions,
  FrameOptions,
} from './dto';
import {
  QrType,
  ErrorCorrectionLevel,
  OutputFormat,
  WifiEncryption,
  DotPattern,
  EyeStyle,
  GradientType,
  FrameStyle,
} from './dto/qr-type.enum';

interface SvgRenderOpts {
  width: number;
  margin: number;
  foregroundColor: string;
  backgroundColor: string;
  dotPattern: DotPattern;
  eyeStyle: EyeStyle;
  gradient?: GradientOptions;
  eyeColor?: EyeColorOptions;
  frame?: FrameOptions;
  transparentBackground: boolean;
}

@Injectable()
export class QrService {
  /**
   * Generate a QR code image (PNG buffer or SVG string).
   */
  async generate(
    dto: GenerateQrDto,
    logoFile?: Express.Multer.File,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const payload = this.buildPayload(dto);
    const ecl = dto.errorCorrection ?? ErrorCorrectionLevel.HIGH;
    const format = dto.format ?? OutputFormat.PNG;
    const style = dto.style ?? {};
    const width = style.width ?? 800;
    const margin = style.margin ?? 4;

    const qr = (QRCode as any).create(payload, {
      errorCorrectionLevel: ecl,
    });

    const opts: SvgRenderOpts = {
      width,
      margin,
      foregroundColor: style.foregroundColor ?? '#000000',
      backgroundColor: style.backgroundColor ?? '#ffffff',
      dotPattern: style.dotPattern ?? DotPattern.SQUARE,
      eyeStyle: style.eyeStyle ?? EyeStyle.SQUARE,
      gradient: style.gradient,
      eyeColor: style.eyeColor,
      frame: style.frame,
      transparentBackground: style.transparentBackground ?? false,
    };

    const svgString = this.buildSvg(qr.modules, opts);

    if (format === OutputFormat.SVG) {
      return { buffer: Buffer.from(svgString, 'utf-8'), mimeType: 'image/svg+xml' };
    }

    let pngBuffer = await sharp(Buffer.from(svgString)).png().toBuffer();

    if (logoFile) {
      const pngMeta = await sharp(pngBuffer).metadata();
      pngBuffer = await this.overlayLogo(pngBuffer, logoFile.buffer, pngMeta.width ?? width);
    }

    return { buffer: pngBuffer, mimeType: 'image/png' };
  }

  // ── SVG rendering ───────────────────────────────────────

  private buildSvg(
    modules: { size: number; data: Uint8Array },
    opts: SvgRenderOpts,
  ): string {
    const { size, data } = modules;
    const qrPixelSize = opts.width;
    const moduleSize = qrPixelSize / (size + 2 * opts.margin);

    let svgWidth = qrPixelSize;
    let svgHeight = qrPixelSize;
    let qrOffsetX = 0;
    let qrOffsetY = 0;
    let frameBelow = '';
    let frameAround = '';

    const frame = opts.frame;
    if (frame && frame.style !== FrameStyle.NONE) {
      const fc = frame.color ?? '#000000';
      const ftc = frame.textColor ?? '#ffffff';
      const txt = this.escapeXml(frame.text ?? 'SCAN ME');

      if (frame.style === FrameStyle.BANNER) {
        const bannerH = Math.round(qrPixelSize * 0.1);
        svgHeight = qrPixelSize + bannerH;
        frameBelow =
          `<rect x="0" y="${qrPixelSize}" width="${svgWidth}" height="${bannerH}" rx="${moduleSize}" fill="${fc}"/>` +
          `<text x="${svgWidth / 2}" y="${qrPixelSize + bannerH / 2}" ` +
          `font-family="Arial,Helvetica,sans-serif" font-size="${bannerH * 0.45}" font-weight="700" ` +
          `fill="${ftc}" text-anchor="middle" dominant-baseline="central">${txt}</text>`;
      }

      if (frame.style === FrameStyle.BOX) {
        const pad = Math.round(qrPixelSize * 0.04);
        const textH = Math.round(qrPixelSize * 0.07);
        svgWidth = qrPixelSize + 2 * pad;
        svgHeight = qrPixelSize + 2 * pad + textH;
        qrOffsetX = pad;
        qrOffsetY = pad;
        const outerR = moduleSize * 1.5;
        frameAround =
          `<rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" rx="${outerR}" fill="${fc}"/>` +
          `<rect x="${pad}" y="${pad}" width="${qrPixelSize}" height="${qrPixelSize}" rx="${moduleSize}" fill="${opts.backgroundColor}"/>` +
          `<text x="${svgWidth / 2}" y="${pad + qrPixelSize + textH / 2 + pad / 2}" ` +
          `font-family="Arial,Helvetica,sans-serif" font-size="${textH * 0.55}" font-weight="700" ` +
          `fill="${ftc}" text-anchor="middle" dominant-baseline="central">${txt}</text>`;
      }
    }

    const parts: string[] = [];
    parts.push(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}">`,
    );

    if (opts.gradient) {
      parts.push('<defs>');
      parts.push(this.buildGradientDef('qr-fg', opts.gradient, qrOffsetX, qrOffsetY, qrPixelSize));
      parts.push('</defs>');
    }

    if (frameAround) {
      parts.push(frameAround);
    } else {
      if (!opts.transparentBackground) {
        parts.push(`<rect width="${svgWidth}" height="${svgHeight}" fill="${opts.backgroundColor}"/>`);
      }
    }

    const dataFill = opts.gradient ? 'url(#qr-fg)' : opts.foregroundColor;
    const eyeOuterFill = opts.eyeColor?.outerColor ?? dataFill;
    const eyeInnerFill = opts.eyeColor?.innerColor ?? dataFill;

    parts.push(`<g fill="${dataFill}">`);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (!data[row * size + col]) continue;
        if (this.isFinderZone(row, col, size)) continue;

        const x = qrOffsetX + (col + opts.margin) * moduleSize;
        const y = qrOffsetY + (row + opts.margin) * moduleSize;
        parts.push(this.renderModule(x, y, moduleSize, opts.dotPattern));
      }
    }
    parts.push('</g>');

    const eyePositions = [
      { row: 0, col: 0 },
      { row: 0, col: size - 7 },
      { row: size - 7, col: 0 },
    ];
    for (const pos of eyePositions) {
      const ex = qrOffsetX + (pos.col + opts.margin) * moduleSize;
      const ey = qrOffsetY + (pos.row + opts.margin) * moduleSize;
      parts.push(
        this.renderEye(ex, ey, moduleSize, opts.eyeStyle, eyeOuterFill, eyeInnerFill, opts.backgroundColor),
      );
    }

    if (frameBelow) {
      parts.push(frameBelow);
    }

    parts.push('</svg>');
    return parts.join('\n');
  }

  // ── Module renderers ────────────────────────────────────

  private renderModule(x: number, y: number, s: number, pattern: DotPattern): string {
    switch (pattern) {
      case DotPattern.DOTS: {
        const r = s * 0.4;
        return `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${r}"/>`;
      }
      case DotPattern.ROUNDED:
        return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.35}"/>`;
      case DotPattern.DIAMOND: {
        const cx = x + s / 2;
        const cy = y + s / 2;
        const h = s * 0.5;
        return `<path d="M${cx},${cy - h} L${cx + h},${cy} L${cx},${cy + h} L${cx - h},${cy}Z"/>`;
      }
      case DotPattern.CLASSY:
        return `<rect x="${x + s * 0.08}" y="${y + s * 0.08}" width="${s * 0.84}" height="${s * 0.84}"/>`;
      case DotPattern.CLASSY_ROUNDED:
        return `<rect x="${x + s * 0.08}" y="${y + s * 0.08}" width="${s * 0.84}" height="${s * 0.84}" rx="${s * 0.25}"/>`;
      case DotPattern.SQUARE:
      default:
        return `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`;
    }
  }

  // ── Eye renderers ───────────────────────────────────────

  private renderEye(
    ex: number,
    ey: number,
    ms: number,
    style: EyeStyle,
    outerFill: string,
    innerFill: string,
    bgColor: string,
  ): string {
    const s7 = 7 * ms;
    const s5 = 5 * ms;
    const s3 = 3 * ms;
    const o1 = ms;
    const o2 = 2 * ms;

    switch (style) {
      case EyeStyle.CIRCLE: {
        const cx = ex + s7 / 2;
        const cy = ey + s7 / 2;
        return (
          `<circle cx="${cx}" cy="${cy}" r="${s7 / 2}" fill="${outerFill}"/>` +
          `<circle cx="${cx}" cy="${cy}" r="${s5 / 2}" fill="${bgColor}"/>` +
          `<circle cx="${cx}" cy="${cy}" r="${s3 / 2}" fill="${innerFill}"/>`
        );
      }

      case EyeStyle.ROUNDED: {
        const r7 = ms * 1.4;
        const r5 = ms * 0.9;
        const r3 = ms * 0.5;
        return (
          `<rect x="${ex}" y="${ey}" width="${s7}" height="${s7}" rx="${r7}" fill="${outerFill}"/>` +
          `<rect x="${ex + o1}" y="${ey + o1}" width="${s5}" height="${s5}" rx="${r5}" fill="${bgColor}"/>` +
          `<rect x="${ex + o2}" y="${ey + o2}" width="${s3}" height="${s3}" rx="${r3}" fill="${innerFill}"/>`
        );
      }

      case EyeStyle.CLASSY: {
        const r7 = ms * 1.4;
        return (
          `<rect x="${ex}" y="${ey}" width="${s7}" height="${s7}" rx="${r7}" fill="${outerFill}"/>` +
          `<rect x="${ex + o1}" y="${ey + o1}" width="${s5}" height="${s5}" rx="${ms * 0.6}" fill="${bgColor}"/>` +
          `<rect x="${ex + o2}" y="${ey + o2}" width="${s3}" height="${s3}" fill="${innerFill}"/>`
        );
      }

      case EyeStyle.CLASSY_ROUNDED: {
        const r7 = ms * 1.4;
        const r5 = ms * 0.9;
        return (
          `<rect x="${ex}" y="${ey}" width="${s7}" height="${s7}" rx="${r7}" fill="${outerFill}"/>` +
          `<rect x="${ex + o1}" y="${ey + o1}" width="${s5}" height="${s5}" rx="${r5}" fill="${bgColor}"/>` +
          `<rect x="${ex + o2}" y="${ey + o2}" width="${s3}" height="${s3}" rx="${ms * 0.7}" fill="${innerFill}"/>`
        );
      }

      case EyeStyle.DOT: {
        const cx = ex + s7 / 2;
        const cy = ey + s7 / 2;
        return (
          `<circle cx="${cx}" cy="${cy}" r="${s7 / 2}" fill="${outerFill}"/>` +
          `<circle cx="${cx}" cy="${cy}" r="${s5 / 2}" fill="${bgColor}"/>` +
          `<circle cx="${cx}" cy="${cy}" r="${s3 * 0.42}" fill="${innerFill}"/>`
        );
      }

      case EyeStyle.SQUARE:
      default:
        return (
          `<rect x="${ex}" y="${ey}" width="${s7}" height="${s7}" fill="${outerFill}"/>` +
          `<rect x="${ex + o1}" y="${ey + o1}" width="${s5}" height="${s5}" fill="${bgColor}"/>` +
          `<rect x="${ex + o2}" y="${ey + o2}" width="${s3}" height="${s3}" fill="${innerFill}"/>`
        );
    }
  }

  // ── Gradient definition ─────────────────────────────────

  private buildGradientDef(
    id: string,
    gradient: GradientOptions,
    offsetX: number,
    offsetY: number,
    size: number,
  ): string {
    if (gradient.type === GradientType.RADIAL) {
      const cx = offsetX + size / 2;
      const cy = offsetY + size / 2;
      return (
        `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${size / 2}">` +
        `<stop offset="0%" stop-color="${gradient.colorStart}"/>` +
        `<stop offset="100%" stop-color="${gradient.colorEnd}"/>` +
        `</radialGradient>`
      );
    }

    const angle = ((gradient.direction ?? 135) * Math.PI) / 180;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const cx = offsetX + size / 2;
    const cy = offsetY + size / 2;

    return (
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ` +
      `x1="${cx - (dx * size) / 2}" y1="${cy - (dy * size) / 2}" ` +
      `x2="${cx + (dx * size) / 2}" y2="${cy + (dy * size) / 2}">` +
      `<stop offset="0%" stop-color="${gradient.colorStart}"/>` +
      `<stop offset="100%" stop-color="${gradient.colorEnd}"/>` +
      `</linearGradient>`
    );
  }

  // ── Helpers ─────────────────────────────────────────────

  private isFinderZone(row: number, col: number, size: number): boolean {
    if (row < 7 && col < 7) return true;
    if (row < 7 && col >= size - 7) return true;
    if (row >= size - 7 && col < 7) return true;
    return false;
  }

  private escapeXml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── Logo overlay ────────────────────────────────────────

  private async overlayLogo(
    qrBuffer: Buffer,
    logoBuffer: Buffer,
    qrWidth: number,
  ): Promise<Buffer> {
    const logoSize = Math.round(qrWidth * 0.2);
    const padding = Math.round(logoSize * 0.1);
    const totalSize = logoSize + padding * 2;

    const resizedLogo = await sharp(logoBuffer)
      .resize(logoSize, logoSize, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .toBuffer();

    const backgroundSvg =
      `<svg width="${totalSize}" height="${totalSize}">` +
      `<rect x="0" y="0" width="${totalSize}" height="${totalSize}" ` +
      `rx="${Math.round(totalSize * 0.12)}" ry="${Math.round(totalSize * 0.12)}" fill="white"/>` +
      `</svg>`;

    const logoWithBackground = await sharp(Buffer.from(backgroundSvg))
      .composite([{ input: resizedLogo, left: padding, top: padding }])
      .png()
      .toBuffer();

    const qrMeta = await sharp(qrBuffer).metadata();
    const w = qrMeta.width!;
    const h = qrMeta.height!;

    return sharp(qrBuffer)
      .composite([
        {
          input: logoWithBackground,
          left: Math.round((w - totalSize) / 2),
          top: Math.round((h - totalSize) / 2),
        },
      ])
      .png()
      .toBuffer();
  }

  // ── Payload builders ────────────────────────────────────

  private buildPayload(dto: GenerateQrDto): string {
    switch (dto.type) {
      case QrType.URL:
        return this.requireString(dto.data, 'URL data is required');
      case QrType.TEXT:
        return this.requireString(dto.data, 'Text data is required');
      case QrType.PHONE:
        return `tel:${this.requireString(dto.data, 'Phone number is required')}`;
      case QrType.EMAIL:
        return this.buildEmail(dto.email);
      case QrType.SMS:
        return this.buildSms(dto.sms);
      case QrType.WIFI:
        return this.buildWifi(dto.wifi);
      case QrType.VCARD:
        return this.buildVCard(dto.vcard);
      case QrType.EVENT:
        return this.buildEvent(dto.event);
      case QrType.GEO:
        return this.buildGeo(dto.geo);
      default:
        throw new BadRequestException(`Unsupported QR type: ${dto.type}`);
    }
  }

  private requireString(value: string | undefined, msg: string): string {
    if (!value || value.trim().length === 0) throw new BadRequestException(msg);
    return value.trim();
  }

  private buildEmail(p?: EmailPayload): string {
    if (!p?.to) throw new BadRequestException('Email "to" field is required');
    const params: string[] = [];
    if (p.subject) params.push(`subject=${encodeURIComponent(p.subject)}`);
    if (p.body) params.push(`body=${encodeURIComponent(p.body)}`);
    return `mailto:${p.to}${params.length ? '?' + params.join('&') : ''}`;
  }

  private buildSms(p?: SmsPayload): string {
    if (!p?.phone) throw new BadRequestException('SMS phone number is required');
    return `sms:${p.phone}${p.message ? '?body=' + encodeURIComponent(p.message) : ''}`;
  }

  private buildWifi(p?: WifiPayload): string {
    if (!p?.ssid) throw new BadRequestException('WiFi SSID is required');
    const enc = p.encryption ?? WifiEncryption.WPA;
    const esc = (v: string) => v.replace(/([\\;,:"'])/g, '\\$1');
    return `WIFI:T:${enc};S:${esc(p.ssid)};P:${esc(p.password ?? '')};${p.hidden ? 'H:true' : ''};`;
  }

  private buildVCard(p?: VCardPayload): string {
    if (!p?.firstName || !p?.lastName)
      throw new BadRequestException('vCard first and last name are required');
    const l = ['BEGIN:VCARD', 'VERSION:3.0', `N:${p.lastName};${p.firstName};;;`, `FN:${p.firstName} ${p.lastName}`];
    if (p.organization) l.push(`ORG:${p.organization}`);
    if (p.title) l.push(`TITLE:${p.title}`);
    if (p.phone) l.push(`TEL;TYPE=CELL:${p.phone}`);
    if (p.email) l.push(`EMAIL:${p.email}`);
    if (p.website) l.push(`URL:${p.website}`);
    if (p.address) l.push(`ADR:;;${p.address};;;;`);
    l.push('END:VCARD');
    return l.join('\n');
  }

  private buildEvent(p?: EventPayload): string {
    if (!p?.title || !p?.startDate || !p?.endDate)
      throw new BadRequestException('Event title, startDate, and endDate are required');
    const fmt = (iso: string) => {
      const d = new Date(iso);
      if (isNaN(d.getTime())) throw new BadRequestException(`Invalid date: ${iso}`);
      return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    };
    const l = ['BEGIN:VEVENT', `SUMMARY:${p.title}`, `DTSTART:${fmt(p.startDate)}`, `DTEND:${fmt(p.endDate)}`];
    if (p.location) l.push(`LOCATION:${p.location}`);
    if (p.description) l.push(`DESCRIPTION:${p.description}`);
    l.push('END:VEVENT');
    return l.join('\n');
  }

  private buildGeo(p?: GeoPayload): string {
    if (p?.latitude == null || p?.longitude == null)
      throw new BadRequestException('Geo latitude and longitude are required');
    return `geo:${p.latitude},${p.longitude}`;
  }
}
