import type { CommentStatus, SessionStatus, Severity } from '@reviewdeck/shared';
import type { ReactNode } from 'react';
import { ApiError } from '../lib/api';
import { absolute, timeAgo } from '../lib/time';

export function Spinner({ label }: { label?: string }): JSX.Element {
  return (
    <div className="flex items-center gap-2 p-4 text-sm text-slate-500 dark:text-slate-400">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      {label ?? 'Loading…'}
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }): JSX.Element {
  return (
    <div className="animate-pulse space-y-2 p-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-9 rounded bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }): JSX.Element {
  let message = 'Something went wrong';
  let extra: ReactNode = null;
  if (error instanceof ApiError) {
    message = error.message;
    if (error.code === 'GITHUB_RATE_LIMITED') {
      const resetAt = error.details?.resetAt as string | undefined;
      extra = resetAt ? (
        <p className="mt-1 text-xs">
          Rate limited until {new Date(resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      ) : null;
    }
    if (error.code === 'NO_CONNECTION') {
      extra = (
        <p className="mt-1 text-xs">
          Add your GitHub token in{' '}
          <a href="/settings" className="underline">
            Settings
          </a>
          .
        </p>
      );
    }
  } else if (error instanceof Error) {
    message = error.message;
  }
  return (
    <div
      role="alert"
      className="m-2 rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200"
    >
      <p>{message}</p>
      {extra}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 rounded border border-rose-400 px-2 py-0.5 text-xs hover:bg-rose-100 dark:hover:bg-rose-900"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
      <p className="font-medium text-slate-700 dark:text-slate-300">{title}</p>
      {hint && <p className="text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
      {action}
    </div>
  );
}

export const SEVERITY_STYLES: Record<Severity, { chip: string; label: string; icon: string }> = {
  BLOCKER: { chip: 'bg-red-600 text-white', label: 'Blocker', icon: '🛑' },
  ISSUE: { chip: 'bg-amber-600 text-white', label: 'Issue', icon: '⚠️' },
  SUGGESTION: { chip: 'bg-blue-600 text-white', label: 'Suggestion', icon: '💡' },
  NITPICK: { chip: 'bg-slate-500 text-white', label: 'Nitpick', icon: '🔍' },
  PRAISE: { chip: 'bg-emerald-600 text-white', label: 'Praise', icon: '🎉' },
};

export function SeverityChip({ severity, small }: { severity: Severity; small?: boolean }): JSX.Element {
  const s = SEVERITY_STYLES[severity];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${s.chip} ${
        small ? 'px-1.5 py-0 text-[10px]' : 'px-2 py-0.5 text-xs'
      }`}
    >
      {s.icon} {s.label}
    </span>
  );
}

const SESSION_STATUS_STYLES: Record<SessionStatus, string> = {
  DRAFT: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  PUBLISHING: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  PUBLISHED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
  PARTIALLY_PUBLISHED: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  ARCHIVED: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function StatusChip({ status }: { status: SessionStatus }): JSX.Element {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SESSION_STATUS_STYLES[status]}`}>
      {status.toLowerCase().replace('_', ' ')}
    </span>
  );
}

export function CommentStatusBadge({ status }: { status: CommentStatus }): JSX.Element | null {
  if (status === 'DRAFT') return null;
  const styles: Record<CommentStatus, string> = {
    DRAFT: '',
    PUBLISHED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
    FAILED: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200',
    ORPHANED: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  };
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${styles[status]}`}>
      {status === 'ORPHANED' ? '🔗✂ orphaned' : status.toLowerCase()}
    </span>
  );
}

export function TimeAgo({ iso }: { iso: string }): JSX.Element {
  return (
    <time dateTime={iso} title={absolute(iso)}>
      {timeAgo(iso)}
    </time>
  );
}
