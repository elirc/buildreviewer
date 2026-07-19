import type { ZodType } from 'zod';
import { AppError } from './errors';

/** Parse a request body/query with Zod; failures become VALIDATION_ERROR 400s. */
export function parseDto<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const summary = result.error.issues
      .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
      .join('; ');
    throw AppError.validation(summary, { issues: result.error.issues });
  }
  return result.data;
}
