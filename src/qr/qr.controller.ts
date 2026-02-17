import {
  Controller,
  Post,
  Body,
  UploadedFile,
  UseInterceptors,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiProduces,
  ApiExtraModels,
} from '@nestjs/swagger';
import { Response } from 'express';
import { QrService } from './qr.service';
import { GenerateQrDto, StyleOptions, GradientOptions, EyeColorOptions, FrameOptions } from './dto';

@ApiTags('QR Code Generation')
@ApiExtraModels(GenerateQrDto, StyleOptions, GradientOptions, EyeColorOptions, FrameOptions)
@Controller('api/qr')
export class QrController {
  constructor(private readonly qrService: QrService) {}

  /**
   * Supports logo upload via multipart form data.
   */
  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('logo', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.match(/^image\/(png|jpeg|jpg|gif|webp|svg\+xml)$/)) {
          return cb(new Error('Only image files are allowed for logos'), false);
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({
    summary: 'Generate a QR code (multipart with optional logo)',
    description: [
      'Creates a fully-customizable QR code and returns it as a binary image.',
      '',
      '**Supported data types:** URL, plain text, email (mailto), phone (tel), SMS, WiFi, vCard contact, calendar event, and geo-location.',
      '',
      '**Customization features:**',
      '- 6 dot patterns (square, dots, rounded, diamond, classy, classy-rounded)',
      '- 6 eye / finder-pattern styles (square, rounded, circle, classy, classy-rounded, dot)',
      '- Solid color or linear / radial gradient fill',
      '- Independent eye (finder-pattern) colors',
      '- Decorative frame with call-to-action text',
      '- Logo overlay (PNG output only)',
      '',
      'Send the configuration as a JSON string in the `payload` form field and optionally attach a `logo` image file.',
    ].join('\n'),
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['payload'],
      properties: {
        payload: {
          type: 'string',
          description: 'JSON-stringified GenerateQrDto object. See the /generate/json endpoint schema for the full shape.',
          example: JSON.stringify(
            {
              type: 'url',
              data: 'https://github.com/withbaks',
              errorCorrection: 'H',
              format: 'png',
              style: {
                foregroundColor: '#000000',
                backgroundColor: '#ffffff',
                width: 800,
                margin: 4,
                dotPattern: 'rounded',
                eyeStyle: 'circle',
                gradient: { type: 'linear', colorStart: '#000000', colorEnd: '#444444', direction: 135 },
                eyeColor: { outerColor: '#000000', innerColor: '#333333' },
              },
            },
            null,
            2,
          ),
        },
        logo: {
          type: 'string',
          format: 'binary',
          description: 'Optional logo image to overlay in the QR center (PNG, JPEG, WebP, GIF, SVG — max 5 MB). Only applied when format is `png`.',
        },
      },
    },
  })
  @ApiProduces('image/png', 'image/svg+xml')
  @ApiResponse({
    status: 200,
    description: 'QR code image returned as binary. Content-Type is `image/png` or `image/svg+xml` depending on the requested format.',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error — missing required fields, invalid enum value, or malformed JSON in the payload field.',
    schema: {
      example: { statusCode: 400, message: 'URL data is required', error: 'Bad Request' },
    },
  })
  async generate(
    @Body('payload') payloadRaw: string,
    @UploadedFile() logo: Express.Multer.File | undefined,
    @Res() res: Response,
  ): Promise<void> {
    let dto: GenerateQrDto;
    try {
      dto = JSON.parse(payloadRaw);
    } catch {
      res.status(HttpStatus.BAD_REQUEST).json({ message: 'Invalid JSON in payload field' });
      return;
    }

    const result = await this.qrService.generate(dto, logo);
    const ext = result.mimeType === 'image/svg+xml' ? 'svg' : 'png';

    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `inline; filename="qrcode.${ext}"`,
      'Content-Length': result.buffer.length.toString(),
      'Cache-Control': 'no-cache',
    });
    res.send(result.buffer);
  }

  /**
   * Simpler JSON endpoint — no logo support.
   */
  @Post('generate/json')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate a QR code (JSON body — no logo)',
    description: [
      'Accepts a plain JSON body and returns a QR code image. All customization options (patterns, eyes, gradient, frame) are supported.',
      '',
      'This endpoint does **not** accept file uploads. To embed a logo, use the multipart `POST /api/qr/generate` endpoint instead.',
    ].join('\n'),
  })
  @ApiBody({
    type: GenerateQrDto,
    examples: {
      simple_url: {
        summary: 'Simple URL QR code',
        value: {
          type: 'url',
          data: 'https://github.com/withbaks',
          format: 'png',
        },
      },
      styled_url: {
        summary: 'Styled URL QR code with gradient and custom eyes',
        value: {
          type: 'url',
          data: 'https://github.com/withbaks',
          errorCorrection: 'H',
          format: 'png',
          style: {
            dotPattern: 'dots',
            eyeStyle: 'circle',
            gradient: { type: 'linear', colorStart: '#1a1a2e', colorEnd: '#16213e', direction: 135 },
            eyeColor: { outerColor: '#0f3460', innerColor: '#533483' },
            backgroundColor: '#ffffff',
            width: 1024,
            margin: 4,
          },
        },
      },
      wifi: {
        summary: 'WiFi QR code with frame',
        value: {
          type: 'wifi',
          wifi: { ssid: 'GuestNetwork', password: 'welcome123', encryption: 'WPA' },
          format: 'png',
          style: {
            dotPattern: 'rounded',
            eyeStyle: 'rounded',
            foregroundColor: '#000000',
            frame: { style: 'banner', text: 'JOIN WIFI', color: '#000000', textColor: '#ffffff' },
            width: 800,
          },
        },
      },
      vcard: {
        summary: 'vCard contact card',
        value: {
          type: 'vcard',
          vcard: {
            firstName: 'Korede',
            lastName: 'Baks',
            organization: 'Open Source',
            email: 'hello@withbaks.com',
            website: 'https://linkedin.com/in/withbaks',
          },
          format: 'svg',
          style: { dotPattern: 'square', eyeStyle: 'square', foregroundColor: '#000000' },
        },
      },
    },
  })
  @ApiProduces('image/png', 'image/svg+xml')
  @ApiResponse({
    status: 200,
    description: 'QR code image returned as binary. Content-Type matches the requested format.',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error — see message for details.',
    schema: {
      example: { statusCode: 400, message: ['data must be a string'], error: 'Bad Request' },
    },
  })
  async generateJson(
    @Body() dto: GenerateQrDto,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.qrService.generate(dto);
    const ext = result.mimeType === 'image/svg+xml' ? 'svg' : 'png';

    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `inline; filename="qrcode.${ext}"`,
      'Content-Length': result.buffer.length.toString(),
      'Cache-Control': 'no-cache',
    });
    res.send(result.buffer);
  }
}
