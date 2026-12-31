import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.use(helmet());

  // Batasi origin hanya bila CORS_ORIGIN diisi (pisahkan dengan koma).
  // Kosong = semua origin diizinkan, sama seperti perilaku sebelumnya.
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (allowedOrigins && allowedOrigins.length > 0) {
    app.enableCors({ origin: allowedOrigins });
  } else {
    app.enableCors();
  }

  // Semua rute dilayani di bawah /api agar cocok dengan rewrite Vercel
  // (/api/(.*) -> service backend) dan proxy Vite saat pengembangan lokal.
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
