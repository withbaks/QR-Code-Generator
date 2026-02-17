export enum QrType {
  URL = 'url',
  TEXT = 'text',
  EMAIL = 'email',
  PHONE = 'phone',
  SMS = 'sms',
  WIFI = 'wifi',
  VCARD = 'vcard',
  EVENT = 'event',
  GEO = 'geo',
}

export enum ErrorCorrectionLevel {
  LOW = 'L',
  MEDIUM = 'M',
  QUARTILE = 'Q',
  HIGH = 'H',
}

export enum WifiEncryption {
  WPA = 'WPA',
  WEP = 'WEP',
  NONE = 'nopass',
}

export enum OutputFormat {
  PNG = 'png',
  SVG = 'svg',
}

export enum DotPattern {
  SQUARE = 'square',
  DOTS = 'dots',
  ROUNDED = 'rounded',
  DIAMOND = 'diamond',
  CLASSY = 'classy',
  CLASSY_ROUNDED = 'classy-rounded',
}

export enum EyeStyle {
  SQUARE = 'square',
  ROUNDED = 'rounded',
  CIRCLE = 'circle',
  CLASSY = 'classy',
  CLASSY_ROUNDED = 'classy-rounded',
  DOT = 'dot',
}

export enum GradientType {
  LINEAR = 'linear',
  RADIAL = 'radial',
}

export enum FrameStyle {
  NONE = 'none',
  BOX = 'box',
  BANNER = 'banner',
}
