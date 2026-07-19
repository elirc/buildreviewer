import { useState } from 'react';
import { ErrorBox, Skeleton } from '../components/ui';
import { useConnection, useDeleteConnection, useSetConnection } from '../lib/queries';

export default function Settings(): JSX.Element {
  const connection = useConnection();
  const setConnection = useSetConnection();
  const deleteConnection = useDeleteConnection();
  const [token, setToken] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);

  const save = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!token.trim()) return;
    setConnection.mutate(token.trim(), { onSuccess: () => setToken('') });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6">
      <h1 className="text-xl font-semibold">Settings</h1>

      <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-medium">GitHub connection</h2>
        {connection.isLoading ? (
          <Skeleton rows={1} />
        ) : connection.data?.connected ? (
          <div className="mt-3 flex items-center gap-3">
            {connection.data.avatarUrl && (
              <img src={connection.data.avatarUrl} alt="" className="h-12 w-12 rounded-full" />
            )}
            <div>
              <p className="font-medium">{connection.data.name || connection.data.login}</p>
              <p className="text-sm text-slate-500">@{connection.data.login}</p>
              <p className="text-xs text-slate-400">token {connection.data.tokenHint}</p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Not connected. Paste a token below to get started.</p>
        )}

        <form onSubmit={save} className="mt-4 space-y-3">
          <label className="block text-sm font-medium" htmlFor="token">
            {connection.data?.connected ? 'Replace token' : 'Personal Access Token'}
          </label>
          <input
            id="token"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ghp_… or github_pat_…"
            autoComplete="off"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={setConnection.isPending || !token.trim()}
              className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {setConnection.isPending ? 'Verifying with GitHub…' : 'Save token'}
            </button>
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="text-sm text-blue-600 hover:underline"
            >
              How to create a token
            </button>
          </div>
          {setConnection.isError && <ErrorBox error={setConnection.error} />}
        </form>

        {showHelp && (
          <div className="mt-4 rounded-md bg-slate-100 p-3 text-sm dark:bg-slate-800">
            <p className="font-medium">Required scopes</p>
            <ul className="mt-1 list-inside list-disc space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                <b>Classic PAT:</b> the <code className="font-mono">repo</code> scope.
              </li>
              <li>
                <b>Fine-grained token:</b> <i>Pull requests: Read &amp; write</i>, <i>Contents: Read</i>,{' '}
                <i>Metadata: Read</i> on the repos you want to review.
              </li>
            </ul>
            <p className="mt-2 text-xs text-slate-500">
              Create one at github.com → Settings → Developer settings → Personal access tokens. The token is
              encrypted with AES-256-GCM and never leaves this machine.
            </p>
          </div>
        )}
      </section>

      {connection.data?.connected && (
        <section className="rounded-lg border border-rose-300 bg-rose-50/50 p-4 dark:border-rose-900 dark:bg-rose-950/30">
          <h2 className="font-medium text-rose-700 dark:text-rose-300">Danger zone</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Disconnecting removes the token and deletes all tracked repos, sessions and drafts.
          </p>
          {confirmingDisconnect ? (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => deleteConnection.mutate(undefined, { onSuccess: () => setConfirmingDisconnect(false) })}
                disabled={deleteConnection.isPending}
                className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Yes, disconnect and delete everything
              </button>
              <button
                onClick={() => setConfirmingDisconnect(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingDisconnect(true)}
              className="mt-3 rounded-md border border-rose-400 px-3 py-1.5 text-sm text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/40"
            >
              Disconnect
            </button>
          )}
          {deleteConnection.isError && <ErrorBox error={deleteConnection.error} />}
        </section>
      )}
    </div>
  );
}
