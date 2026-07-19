import 'reflect-metadata';
import { loadConfig } from './config';

// Validate the environment before anything else touches it (fails fast).
const config = loadConfig();

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppExceptionFilter } from './common/app-exception.filter';
import { redact } from './common/redact';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bodyParser: false, logger: ['log', 'warn', 'error'] });
  app.use(helmet());
  app.use(json({ limit: '1mb' }));
  app.setGlobalPrefix('api');
  app.enableCors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] });
  app.useGlobalFilters(new AppExceptionFilter());

  if (process.env.NODE_ENV !== 'production') {
    const logger = new Logger('Request');
    app.use((req: { method: string; originalUrl: string }, _res: unknown, next: () => void) => {
      logger.log(redact(`${req.method} ${req.originalUrl}`));
      next();
    });
  }

  await app.listen(config.PORT, config.HOST);
  new Logger('Bootstrap').log(`ReviewDeck API listening on http://${config.HOST}:${config.PORT}/api`);
}

void bootstrap();
