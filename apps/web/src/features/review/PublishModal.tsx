import { useState } from 'react';
import { buildTally, VERDICTS, type DraftCommentDto, type SessionDetailDto, type Verdict } from '@reviewdeck/shared';
import { ErrorBox, SeverityChip } from '../../components/ui';

export interface PublishModalProps {
  session: SessionDetailDto;
  connectionLogin?: string;
  /** Live head sha from GitHub (undefined while loading). */
  liveHeadSha?: string;
  publishing: boolean;
  publishError: unknown;
  onPublish: (summaryBody: string, verdict: Verdict) => void;
  onClose: () => void;
}

const VERDICT_LABELS: Record<Verdict, string> = {
  COMMENT: 'Comment',
  APPROVE: 'Approve',
  REQUEST_CHANGES: 'Request changes',
};

export default function PublishModal({
  session,
  connectionLogin,
  liveHeadSha,
  publishing,
  publishError,
  onPublish,
  onClose,
}: PublishModalProps): JSX.Element {
  const [summary, setSummary] = useState(session.summaryBody);
  const [verdict, setVerdict] = useState<Verdict>(session.verdict);

  const publishable = session.comments.filter((c) => c.status === 'DRAFT' || c.status === 'FAILED');
  const excluded = session.comments.filter((c) => c.status === 'ORPHANED');
  const failed = session.comments.filter((c) => c.status === 'FAILED');
  const ownPr = connectionLogin !== undefined && connectionLogin === session.prAuthor;
  const drifted = liveHeadSha !== undefined && liveHeadSha !== session.headSha;
  const nothingToPublish = publishable.length === 0 && summary.trim() === '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Publish review</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {session.repoOwner}/{session.repoName}#{session.prNumber} · one GitHub review with{' '}
          {publishable.length} comment{publishable.length === 1 ? '' : 's'}
        </p>

        {drifted && (
          <div className="mt-3 rounded-md border border-amber-400 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
            ⚠️ The PR has new commits since this session's snapshot — close this dialog and <b>Sync</b> before
            publishing.
          </div>
        )}

        <label className="mt-4 block text-sm font-medium">Review summary (markdown)</label>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={5}
          placeholder="Overall thoughts on this PR…"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />

        <fieldset className="mt-3">
          <legend className="text-sm font-medium">Verdict</legend>
          <div className="mt-1 flex gap-3">
            {VERDICTS.map((v) => {
              const disabled = ownPr && v !== 'COMMENT';
              return (
                <label
                  key={v}
                  title={disabled ? 'GitHub does not allow this verdict on your own PR' : undefined}
                  className={`flex items-center gap-1.5 text-sm ${disabled ? 'cursor-not-allowed text-slate-400' : 'cursor-pointer'}`}
                >
                  <input
                    type="radio"
                    name="verdict"
                    checked={verdict === v}
                    disabled={disabled}
                    onChange={() => setVerdict(v)}
                    className="accent-blue-600"
                  />
                  {VERDICT_LABELS[v]}
                </label>
              );
            })}
          </div>
          {ownPr && (
            <p className="mt-1 text-xs text-slate-500">
              You authored this PR, so only “Comment” is available.
            </p>
          )}
        </fieldset>

        {publishable.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium">
              Will be published{' '}
              <span className="font-normal text-slate-500">
                — {buildTally(publishable.map((c) => c.severity))}
              </span>
            </p>
            <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2 dark:border-slate-700">
              {publishable.map((c: DraftCommentDto) => (
                <li key={c.id} className="flex items-center gap-2 text-xs">
                  <SeverityChip severity={c.severity} small />
                  <span className="truncate font-mono text-slate-500">
                    {c.filePath}:{c.startLine != null ? `${c.startLine}–` : ''}{c.line}
                  </span>
                  <span className="truncate">{c.body.split('\n')[0]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {excluded.length > 0 && (
          <div className="mt-3 rounded-md border border-amber-300 bg-amber-50/60 p-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {excluded.length} orphaned draft{excluded.length === 1 ? '' : 's'} will be <b>excluded</b> (anchor lost
            after sync). Re-anchor them to include them.
          </div>
        )}
        {failed.length > 0 && (
          <div className="mt-2 rounded-md border border-rose-300 bg-rose-50/60 p-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {failed.length} draft{failed.length === 1 ? '' : 's'} failed on the last publish attempt — they will be
            retried.
          </div>
        )}

        {publishError != null && <div className="mt-3"><ErrorBox error={publishError} /></div>}

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md border border-slate-300 px-4 py-1.5 text-sm dark:border-slate-700">
            Cancel
          </button>
          <button
            onClick={() => onPublish(summary, verdict)}
            disabled={publishing || drifted || nothingToPublish || liveHeadSha === undefined}
            title={
              drifted
                ? 'Sync required — PR has new commits'
                : nothingToPublish
                  ? 'Add at least one draft or a summary'
                  : undefined
            }
            className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {publishing ? 'Publishing…' : liveHeadSha === undefined ? 'Checking PR…' : 'Publish to GitHub'}
          </button>
        </div>
      </div>
    </div>
  );
}
