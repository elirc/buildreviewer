export const SEVERITIES = ['BLOCKER', 'ISSUE', 'SUGGESTION', 'NITPICK', 'PRAISE'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const SESSION_STATUSES = [
  'DRAFT',
  'PUBLISHING',
  'PUBLISHED',
  'PARTIALLY_PUBLISHED',
  'ARCHIVED',
] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const COMMENT_STATUSES = ['DRAFT', 'PUBLISHED', 'FAILED', 'ORPHANED'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const VERDICTS = ['COMMENT', 'APPROVE', 'REQUEST_CHANGES'] as const;
export type Verdict = (typeof VERDICTS)[number];

export const SIDES = ['LEFT', 'RIGHT'] as const;
export type Side = (typeof SIDES)[number];

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'NO_CONNECTION',
  'GITHUB_UNAUTHORIZED',
  'GITHUB_FORBIDDEN',
  'GITHUB_RATE_LIMITED',
  'GITHUB_UNPROCESSABLE',
  'SESSION_NOT_DRAFT',
  'HEAD_SHA_DRIFT',
  'PUBLISH_AMBIGUOUS',
  'INTERNAL',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}
