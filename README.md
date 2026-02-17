# Open Source QR Code Generator

A free, open-source QR code generator with custom dot patterns, eye styles, gradient fills, frames, logo embedding, and a clean black-and-white UI. Built with **NestJS** and **TypeScript**.

![NestJS](https://img.shields.io/badge/NestJS-10-red?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **9 QR Code Types** — URL, Text, Email, Phone, SMS, WiFi, vCard, Calendar Event, Geo Location
- **6 Dot Patterns** — Square, Dots, Rounded, Diamond, Classy, Classy-Rounded
- **6 Eye Styles** — Square, Rounded, Circle, Classy, Classy-Rounded, Dot
- **Gradient Fills** — Linear or radial gradients with configurable direction
- **Custom Eye Colors** — Independent outer ring and inner dot colors
- **Frames** — Box or banner style with custom call-to-action text
- **Logo Embedding** — Upload any image and it gets composited into the QR center
- **Transparent Background** — Export with no background (PNG)
- **Error Correction** — 4 levels (L / M / Q / H) for optimal scannability
- **Dual Output** — Download as PNG (up to 4096 px) or SVG (vector)
- **Swagger API Docs** — Interactive API documentation with examples at `/api/docs`
- **Clean B&W UI** — Minimal, modern interface with tabbed customization

## Tech Stack

| Layer      | Technology                                |
| ---------- | ----------------------------------------- |
| Backend    | NestJS 10, TypeScript 5                   |
| QR Engine  | `qrcode` (matrix generation)              |
| Rendering  | Custom SVG builder (patterns, eyes, etc.) |
| Image Proc | `sharp` (SVG → PNG, logo overlay)         |
| Validation | `class-validator`, `class-transformer`    |
| API Docs   | `@nestjs/swagger` (OpenAPI 3)             |
| Frontend   | Vanilla HTML / CSS / JS (no build step)   |

## Quick Start

```bash
# Install dependencies
npm install

# Start in development mode (hot-reload)
npm run start:dev

# Or build and run for production
npm run build
npm run start:prod
```

The app will be available at:

- **UI**: [http://localhost:3000](http://localhost:3000)
- **API Docs**: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

## API Endpoints

### `POST /api/qr/generate` — Multipart (with logo support)

Full-featured endpoint. Send configuration as JSON in the `payload` form field and optionally attach a `logo` image file.

| Field     | Type   | Description                          |
| --------- | ------ | ------------------------------------ |
| `payload` | string | JSON-stringified GenerateQrDto       |
| `logo`    | file   | Optional image file (max 5 MB)       |

### `POST /api/qr/generate/json` — JSON body (no logo)

Simpler endpoint that accepts a plain JSON body. All style options are supported.

### Example Payload

```json
{
  "type": "url",
  "data": "https://github.com/withbaks",
  "errorCorrection": "H",
  "format": "png",
  "style": {
    "dotPattern": "dots",
    "eyeStyle": "circle",
    "gradient": {
      "type": "linear",
      "colorStart": "#1a1a2e",
      "colorEnd": "#16213e",
      "direction": 135
    },
    "eyeColor": {
      "outerColor": "#0f3460",
      "innerColor": "#333333"
    },
    "backgroundColor": "#ffffff",
    "width": 1024,
    "margin": 4,
    "frame": {
      "style": "banner",
      "text": "SCAN ME",
      "color": "#000000",
      "textColor": "#ffffff"
    }
  }
}
```

### Supported QR Types

| Type    | Required Fields                              |
| ------- | -------------------------------------------- |
| `url`   | `data`                                       |
| `text`  | `data`                                       |
| `phone` | `data`                                       |
| `email` | `email.to`                                   |
| `sms`   | `sms.phone`                                  |
| `wifi`  | `wifi.ssid`                                  |
| `vcard` | `vcard.firstName`, `vcard.lastName`          |
| `event` | `event.title`, `event.startDate`, `event.endDate` |
| `geo`   | `geo.latitude`, `geo.longitude`              |

### Style Options

| Option                 | Type    | Description                                 |
| ---------------------- | ------- | ------------------------------------------- |
| `foregroundColor`      | hex     | Solid module color (ignored if gradient set) |
| `backgroundColor`      | hex     | Background color                            |
| `width`                | number  | Output width in px (100–4096)               |
| `margin`               | number  | Quiet-zone margin in modules (0–20)         |
| `dotPattern`           | enum    | square, dots, rounded, diamond, classy, classy-rounded |
| `eyeStyle`             | enum    | square, rounded, circle, classy, classy-rounded, dot |
| `gradient`             | object  | `{ type, colorStart, colorEnd, direction }` |
| `eyeColor`             | object  | `{ outerColor, innerColor }`                |
| `frame`                | object  | `{ style, text, color, textColor }`         |
| `transparentBackground`| boolean | Transparent background (PNG only)           |

## Project Structure

```
qr-forge/
├── src/
│   ├── main.ts                    # Bootstrap, Swagger setup, CORS
│   ├── app.module.ts              # Root module, static file serving
│   └── qr/
│       ├── qr.module.ts           # QR feature module
│       ├── qr.controller.ts       # REST endpoints with Swagger docs
│       ├── qr.service.ts          # Custom SVG rendering + logo overlay
│       └── dto/
│           ├── index.ts
│           ├── qr-type.enum.ts    # Enums (types, patterns, eyes, etc.)
│           └── generate-qr.dto.ts # Validated DTOs
├── public/
│   └── index.html                 # Frontend UI
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── nest-cli.json
└── README.md
```

## Author

**Korede**
- [LinkedIn](https://linkedin.com/in/withbaks)
- [X / Twitter](https://x.com/withbaks)

## License

MIT
