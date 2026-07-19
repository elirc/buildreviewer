import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorBox, Skeleton, TimeAgo } from '../components/ui';
import { useCreateSession, usePulls, useRepos } from '../lib/queries';

export default function RepoPulls(): JSX.Element {
  const { id = '' } = useParams();
  const repos = useRepos();
  const pulls = usePulls(id);
  const createSession = useCreateSession();
  const navigate = useNavigate();
  const repo = repos.data?.find((r) => r.id === id);

  const startReview = (prNumber: number): void => {
    createSession.mutate(
      { repositoryId: id, prNumber },
      { onSuccess: (session) => navigate(`/review/${session.id}`) },
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">
        {repo ? `${repo.owner}/${repo.name}` : 'Repository'} — open pull requests
      </h1>
      {pulls.isLoading ? (
        <Skeleton rows={5} />
      ) : pulls.isError ? (
        <ErrorBox error={pulls.error} onRetry={() => pulls.refetch()} />
      ) : pulls.data && pulls.data.length > 0 ? (
        <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900">
          <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800">
            <tr>
              <th className="px-4 py-2">Pull request</th>
              <th className="px-4 py-2">Author</th>
              <th className="px-4 py-2">Branches</th>
              <th className="px-4 py-2">Updated</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pulls.data.map((p) => (
              <tr key={p.number}>
                <td className="px-4 py-2.5">
                  <span className="font-medium">#{p.number}</span> {p.title}{' '}
                  {p.draft && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      draft
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-1.5">
                    {p.authorAvatar && <img src={p.authorAvatar} alt="" className="h-5 w-5 rounded-full" />}
                    {p.author}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                  {p.baseRef} ← {p.headRef}
                </td>
                <td className="px-4 py-2.5 text-slate-500">
                  <TimeAgo iso={p.updatedAt} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  {p.existingSessionId ? (
                    <button
                      onClick={() => navigate(`/review/${p.existingSessionId}`)}
                      className="rounded-md border border-blue-600 px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                    >
                      Resume session
                    </button>
                  ) : (
                    <button
                      onClick={() => startReview(p.number)}
                      disabled={createSession.isPending}
                      className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Start review
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState title="No open pull requests 🎉" hint="Everything's merged. Time for coffee." />
      )}
      {createSession.isError && <ErrorBox error={createSession.error} />}
    </div>
  );
}
