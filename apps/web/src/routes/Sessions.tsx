import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SESSION_STATUSES } from '@reviewdeck/shared';
import { EmptyState, ErrorBox, Skeleton, StatusChip, TimeAgo } from '../components/ui';
import { useSessions } from '../lib/queries';
import { isDrifted } from '../lib/viewed';

export default function Sessions(): JSX.Element {
  const [filter, setFilter] = useState<string>('');
  const sessions = useSessions(filter || undefined);

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Review sessions</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All statuses</option>
          {SESSION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toLowerCase().replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>
      {sessions.isLoading ? (
        <Skeleton rows={5} />
      ) : sessions.isError ? (
        <ErrorBox error={sessions.error} onRetry={() => sessions.refetch()} />
      ) : sessions.data && sessions.data.length > 0 ? (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {sessions.data.map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/review/${s.id}`} className="font-medium hover:text-blue-600">
                  {s.repoOwner}/{s.repoName}#{s.prNumber} — {s.prTitle}
                </Link>
                <p className="text-xs text-slate-500">
                  by {s.prAuthor} · {s.baseRef} ← {s.headRef} · created <TimeAgo iso={s.createdAt} />
                </p>
              </div>
              {s.status === 'DRAFT' && isDrifted(s.id) && (
                <span title="PR has newer commits than this session's snapshot">⚠️</span>
              )}
              <span className="text-xs text-slate-500">{s.commentCount} drafts</span>
              <StatusChip status={s.status} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No sessions here"
          hint={filter ? 'Try a different status filter.' : 'Start a review from a repo’s PR list.'}
        />
      )}
    </div>
  );
}
