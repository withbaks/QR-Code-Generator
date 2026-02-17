import {
  IsEnum,
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  Min,
  Max,
  ValidateNested,
  IsHexColor,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  QrType,
  ErrorCorrectionLevel,
  WifiEncryption,
  OutputFormat,
  DotPattern,
  EyeStyle,
  GradientType,
  FrameStyle,
} from './qr-type.enum';

// ── Type-specific payloads ────────────────────────────────

export class EmailPayload {
  @ApiProperty({ example: 'hello@example.com', description: 'Recipient email address' })
  @IsString()
  to: string;

  @ApiPropertyOptional({ example: 'Meeting Follow-up', description: 'Email subject line' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiPropertyOptional({ example: 'Hi, just following up on our meeting.', description: 'Email body text' })
  @IsOptional()
  @IsString()
  body?: string;
}

export class SmsPayload {
  @ApiProperty({ example: '+1234567890', description: 'Recipient phone number in international format' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ example: 'Hello!', description: 'Pre-filled SMS message body' })
  @IsOptional()
  @IsString()
  message?: string;
}

export class WifiPayload {
  @ApiProperty({ example: 'MyNetwork', description: 'WiFi network name (SSID)' })
  @IsString()
  ssid: string;

  @ApiPropertyOptional({ example: 'supersecret123', description: 'WiFi password' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({ enum: WifiEncryption, default: WifiEncryption.WPA, description: 'Encryption type' })
  @IsOptional()
  @IsEnum(WifiEncryption)
  encryption?: WifiEncryption;

  @ApiPropertyOptional({ default: false, description: 'Whether the network is hidden' })
  @IsOptional()
  @IsBoolean()
  hidden?: boolean;
}

export class VCardPayload {
  @ApiProperty({ example: 'John', description: 'Contact first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Contact last name' })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({ example: 'Acme Corp', description: 'Organization or company name' })
  @IsOptional()
  @IsString()
  organization?: string;

  @ApiPropertyOptional({ example: 'Software Engineer', description: 'Job title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: '+1234567890', description: 'Phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'john@acme.com', description: 'Email address' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 'https://acme.com', description: 'Personal or company website' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: '123 Main St, Springfield, IL 62701', description: 'Mailing address' })
  @IsOptional()
  @IsString()
  address?: string;
}

export class EventPayload {
  @ApiProperty({ example: 'Team Standup', description: 'Event title/summary' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Conference Room A', description: 'Event location' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ example: '2026-03-15T09:00:00', description: 'ISO 8601 start date-time' })
  @IsString()
  startDate: string;

  @ApiProperty({ example: '2026-03-15T10:00:00', description: 'ISO 8601 end date-time' })
  @IsString()
  endDate: string;

  @ApiPropertyOptional({ example: 'Weekly sync meeting', description: 'Event description' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class GeoPayload {
  @ApiProperty({ example: 40.7128, description: 'Latitude coordinate' })
  @IsNumber()
  latitude: number;

  @ApiProperty({ example: -74.006, description: 'Longitude coordinate' })
  @IsNumber()
  longitude: number;
}

// ── Style sub-options ─────────────────────────────────────

export class GradientOptions {
  @ApiProperty({
    enum: GradientType,
    example: GradientType.LINEAR,
    description: 'Gradient type — linear or radial',
  })
  @IsEnum(GradientType)
  type: GradientType;

  @ApiProperty({ example: '#000000', description: 'Gradient start color (hex)' })
  @IsHexColor()
  colorStart: string;

  @ApiProperty({ example: '#555555', description: 'Gradient end color (hex)' })
  @IsHexColor()
  colorEnd: string;

  @ApiPropertyOptional({
    example: 135,
    description: 'Direction angle in degrees for linear gradient (0 = top-to-bottom, 90 = left-to-right, 135 = diagonal). Ignored for radial gradients.',
    default: 135,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(360)
  direction?: number;
}

export class EyeColorOptions {
  @ApiPropertyOptional({ example: '#000000', description: 'Color for the outer ring of the finder patterns (eyes)' })
  @IsOptional()
  @IsHexColor()
  outerColor?: string;

  @ApiPropertyOptional({ example: '#000000', description: 'Color for the inner dot of the finder patterns (eyes)' })
  @IsOptional()
  @IsHexColor()
  innerColor?: string;
}

export class FrameOptions {
  @ApiProperty({
    enum: FrameStyle,
    example: FrameStyle.BANNER,
    description: 'Frame style — "none" for no frame, "box" for bordered frame, "banner" for a colored strip below the QR',
  })
  @IsEnum(FrameStyle)
  style: FrameStyle;

  @ApiPropertyOptional({ example: 'SCAN ME', description: 'Call-to-action text displayed on the frame (max 20 characters)' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  text?: string;

  @ApiPropertyOptional({ example: '#000000', description: 'Frame background color' })
  @IsOptional()
  @IsHexColor()
  color?: string;

  @ApiPropertyOptional({ example: '#ffffff', description: 'Frame text color' })
  @IsOptional()
  @IsHexColor()
  textColor?: string;
}

// ── Style options ─────────────────────────────────────────

export class StyleOptions {
  @ApiPropertyOptional({ example: '#000000', description: 'Foreground (module) color — used when no gradient is set' })
  @IsOptional()
  @IsHexColor()
  foregroundColor?: string;

  @ApiPropertyOptional({ example: '#ffffff', description: 'Background color' })
  @IsOptional()
  @IsHexColor()
  backgroundColor?: string;

  @ApiPropertyOptional({ example: 800, description: 'Output width in pixels (100–4096). Height auto-scales.' })
  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(4096)
  width?: number;

  @ApiPropertyOptional({ example: 4, description: 'Quiet-zone margin in modules (0–20)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20)
  margin?: number;

  @ApiPropertyOptional({
    enum: DotPattern,
    default: DotPattern.SQUARE,
    description: 'Shape used for data modules — square, dots, rounded, diamond, classy, or classy-rounded',
  })
  @IsOptional()
  @IsEnum(DotPattern)
  dotPattern?: DotPattern;

  @ApiPropertyOptional({
    enum: EyeStyle,
    default: EyeStyle.SQUARE,
    description: 'Shape used for the three finder patterns (eyes) — square, rounded, circle, classy, classy-rounded, or dot',
  })
  @IsOptional()
  @IsEnum(EyeStyle)
  eyeStyle?: EyeStyle;

  @ApiPropertyOptional({ type: GradientOptions, description: 'Apply a gradient fill to data modules instead of a solid foreground color' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GradientOptions)
  gradient?: GradientOptions;

  @ApiPropertyOptional({ type: EyeColorOptions, description: 'Override the eye (finder pattern) colors independently' })
  @IsOptional()
  @ValidateNested()
  @Type(() => EyeColorOptions)
  eyeColor?: EyeColorOptions;

  @ApiPropertyOptional({ type: FrameOptions, description: 'Add a decorative frame around the QR code with optional call-to-action text' })
  @IsOptional()
  @ValidateNested()
  @Type(() => FrameOptions)
  frame?: FrameOptions;

  @ApiPropertyOptional({ default: false, description: 'If true, background is transparent (PNG only)' })
  @IsOptional()
  @IsBoolean()
  transparentBackground?: boolean;
}

// ── Main DTO ──────────────────────────────────────────────

export class GenerateQrDto {
  @ApiProperty({
    enum: QrType,
    example: QrType.URL,
    description: 'The type of data to encode in the QR code',
  })
  @IsEnum(QrType)
  type: QrType;

  @ApiPropertyOptional({
    description: 'Raw data string — used for url, text, and phone types',
    example: 'https://example.com',
  })
  @IsOptional()
  @IsString()
  data?: string;

  @ApiPropertyOptional({ type: EmailPayload, description: 'Email payload — required when type is "email"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => EmailPayload)
  email?: EmailPayload;

  @ApiPropertyOptional({ type: SmsPayload, description: 'SMS payload — required when type is "sms"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => SmsPayload)
  sms?: SmsPayload;

  @ApiPropertyOptional({ type: WifiPayload, description: 'WiFi payload — required when type is "wifi"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => WifiPayload)
  wifi?: WifiPayload;

  @ApiPropertyOptional({ type: VCardPayload, description: 'vCard payload — required when type is "vcard"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => VCardPayload)
  vcard?: VCardPayload;

  @ApiPropertyOptional({ type: EventPayload, description: 'Calendar event payload — required when type is "event"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => EventPayload)
  event?: EventPayload;

  @ApiPropertyOptional({ type: GeoPayload, description: 'Geo-location payload — required when type is "geo"' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoPayload)
  geo?: GeoPayload;

  @ApiPropertyOptional({
    enum: ErrorCorrectionLevel,
    default: ErrorCorrectionLevel.HIGH,
    description: 'Error correction level — L (7%), M (15%), Q (25%), H (30%). Use H when embedding a logo.',
  })
  @IsOptional()
  @IsEnum(ErrorCorrectionLevel)
  errorCorrection?: ErrorCorrectionLevel;

  @ApiPropertyOptional({
    enum: OutputFormat,
    default: OutputFormat.PNG,
    description: 'Output image format — png or svg',
  })
  @IsOptional()
  @IsEnum(OutputFormat)
  format?: OutputFormat;

  @ApiPropertyOptional({ type: StyleOptions, description: 'Visual style options — colors, patterns, eyes, gradient, frame' })
  @IsOptional()
  @ValidateNested()
  @Type(() => StyleOptions)
  style?: StyleOptions;
}
