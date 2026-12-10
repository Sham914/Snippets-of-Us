import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1);
  app.use(cookieParser());
  // The browser talks to the backend through the Next.js /api proxy, so CORS is only a fallback.
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
      'https://snippets-of-us.vercel.app',
    ],
    credentials: true
  });
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`Snippets of Us API listening on :${port}`);
}
bootstrap();
