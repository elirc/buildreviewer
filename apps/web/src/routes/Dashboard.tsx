import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBox, Skeleton, StatusChip, TimeAgo } from '../components/ui';
import { useConnection, useRepos, useSessions, useTrackRepo, useUntrackRepo } from '../lib/queries';

function TrackRepoForm(): JSX.Element {
  const track = useTrackRepo();
  const [value, setValue] = useState('');
  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!value.trim()) return;
    track.mutate({ url: value.trim() }, { onSuccess: () => setValue('') });
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="owner/repo or GitHub URL"
        className="w-72 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
      />
      <button
        type="submit"
        disabled={track.isPending}
        className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {track.isPending ? 'Checking…' : 'Track repo'}
      </button>
      {track.isError && <span className="self-center text-sm text-rose-600">{track.error.message}</span>}
    </form>
  );
}

export default function Dashboard(): JSX.Element {
  const connection = useConnection();
  const repos = useRepos();
  const sessions = useSessions();
  const untrack = useUntrackRepo();

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      {/* Connection card */}
      <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {connection.isLoading ? (
          <Skeleton rows={1} />
        ) : connection.isError ? (
          <ErrorBox error={connection.error} onRetry={() => connection.refetch()} />
        ) : connection.data?.connected ? (
          <div className="flex items-center gap-3">
            {connection.data.avatarUrl && (
              <img src={connection.data.avatarUrl} alt="" className="h-10 w-10 rounded-full" />
            )}
            <div>
              <p className="font-medium">
                Connected as {connection.data.name || connection.data.login}{' '}
                <span className="text-sm text-slate-500">@{connection.data.login}</span>
              </p>
              <p className="text-xs text-slate-500">token {connection.data.tokenHint}</p>
            </div>
            <Link to="/settings" className="ml-auto text-sm text-blue-600 hover:underline">
              Manage
            </Link>
          </div>
        ) : (
          <EmptyState
            title="Not connected to GitHub"
            hint="Add a Personal Access Token to start reviewing pull requests."
            action={
              <Link
                to="/settings"
                className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Open Settings
              </Link>
            }
          />
        )}
      </section>

      {/* Tracked repos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tracked repositories</h2>
          {connection.data?.connected && <TrackRepoForm />}
        </div>
        {repos.isLoading ? (
          <Skeleton />
        ) : repos.isError ? (
          <ErrorBox error={repos.error} onRetry={() => repos.refetch()} />
        ) : repos.data && repos.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {repos.data.map((r) => (
              <div
                key={r.id}
                className="group rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between">
                  <Link to={`/repos/${r.id}`} className="font-medium text-blue-600 hover:underline">
                    {r.owner}/{r.name}
                  </Link>
                  <button
                    onClick={() => untrack.mutate(r.id)}
                    title="Untrack repository"
                    className="invisible text-xs text-slate-400 hover:text-rose-600 group-hover:visible"
                  >
                    ✕
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {r.isPrivate ? 'private' : 'public'} · default {r.defaultBranch}
                </p>
                <p className="mt-2 text-sm">
                  {r.openSessionCount > 0 ? (
                    <span className="text-blue-600">{r.openSessionCount} open session{r.openSessionCount > 1 ? 's' : ''}</span>
                  ) : (
                    <span className="text-slate-500">no open sessions</span>
                  )}
                </p>
              </div>
            ))}
          </div>
        ) : connection.data?.connected ? (
          <EmptyState title="No repositories tracked yet" hint="Track your first repo with the form above — paste owner/name or a GitHub URL." />
        ) : (
          <EmptyState title="Connect to GitHub first" hint="Repositories appear here once you've added a token." />
        )}
      </section>

      {/* Recent sessions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent sessions</h2>
          <Link to="/sessions" className="text-sm text-blue-600 hover:underline">
            View all
          </Link>
        </div>
        {sessions.isLoading ? (
          <Skeleton />
        ) : sessions.isError ? (
          <ErrorBox error={sessions.error} onRetry={() => sessions.refetch()} />
        ) : sessions.data && sessions.data.length > 0 ? (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {sessions.data.slice(0, 6).map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link to={`/review/${s.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-blue-600">
                  {s.repoOwner}/{s.repoName}#{s.prNumber} — {s.prTitle}
                </Link>
                <span className="text-xs text-slate-500">{s.commentCount} drafts</span>
                <StatusChip status={s.status} />
                <span className="text-xs text-slate-400">
                  <TimeAgo iso={s.updatedAt} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No review sessions yet" hint="Open a repo and hit “Start review” on a pull request." />
        )}
      </section>
    </div>
  );
}
