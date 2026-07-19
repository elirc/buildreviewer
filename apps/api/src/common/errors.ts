import type { ErrorCode } from '@reviewdeck/shared';

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static validation(message: string, details?: Record<string, unknown>): AppError {
    return new AppError('VALIDATION_ERROR', message, 400, details);
  }

  static notFound(message = 'Not found'): AppError {
    return new AppError('NOT_FOUND', message, 404);
  }

  static noConnection(): AppError {
    return new AppError('NO_CONNECTION', 'No GitHub connection configured — add a token in Settings', 400);
  }

  static sessionNotDraft(status: string): AppError {
    return new AppError('SESSION_NOT_DRAFT', `Session is ${status}; only DRAFT sessions can be modified`, 409, {
      status,
    });
  }
}
