import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiErrorEnvelope, ErrorCode } from '@reviewdeck/shared';
import type { Response } from 'express';
import { AppError } from './errors';
import { redact } from './redact';

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Http');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    let status = 500;
    let code: ErrorCode = 'INTERNAL';
    let message = 'Internal error';
    let details: Record<string, unknown> | undefined;

    if (exception instanceof AppError) {
      status = exception.status;
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.message;
      code = status === 404 ? 'NOT_FOUND' : status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL';
    } else if (exception instanceof Error) {
      this.logger.error(redact(exception.message), redact(exception.stack ?? ''));
    } else {
      this.logger.error(`Unknown exception: ${redact(String(exception))}`);
    }

    const envelope: ApiErrorEnvelope = { error: { code, message: redact(message), details } };
    res.status(status).json(envelope);
  }
}
