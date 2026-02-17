import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Open Source QR Code Generator API')
    .setDescription(
      [
        'A free, open-source QR code generator API supporting **9 data types**, custom dot patterns, eye styles, gradient fills, frames, and logo embedding.',
        '',
        '### Supported data types',
        'URL, plain text, email, phone, SMS, WiFi, vCard, calendar event, geo-location.',
        '',
        '### Customization',
        '- **6 dot patterns** - square, dots, rounded, diamond, classy, classy-rounded',
        '- **6 eye styles** - square, rounded, circle, classy, classy-rounded, dot',
        '- **Gradient fills** - linear or radial with configurable direction',
        '- **Independent eye colors** - separate outer ring and inner dot colors',
        '- **Frames** - box or banner style with custom call-to-action text',
        '- **Logo overlay** - embed any image in the QR center (PNG output)',
        '',
        '### Output formats',
        'PNG (raster, up to 4096 px) and SVG (vector, infinitely scalable).',
        '',
        'Built by **Korede** - [LinkedIn](https://linkedin.com/in/withbaks) · [X / Twitter](https://x.com/withbaks)',
      ].join('\n'),
    )
    .setVersion('2.0.0')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .setContact('Korede', 'https://github.com/withbaks', '')
    .addTag('QR Code Generation', 'Endpoints for creating customized QR codes')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`\nOpen Source QR Code Generator running at http://localhost:${port}`);
  console.log(`API docs at http://localhost:${port}/api/docs\n`);
}
bootstrap();
