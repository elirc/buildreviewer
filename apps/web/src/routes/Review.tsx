import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { DraftCommentDto, Severity, Verdict } from '@reviewdeck/shared';
import { ErrorBox, Spinner, StatusChip } from '../components/ui';
import DiffViewer from '../features/review/DiffViewer';
import DraftsPanel from '../features/review/DraftsPanel';
import FileTree from '../features/review/FileTree';
import PublishModal from '../features/review/PublishModal';
import { useSelection } from '../features/review/useSelection';
import { api } from '../lib/api';
import {
  useConnection,
  useCreateComment,
  useDeleteComment,
  usePatchComment,
  usePublishSession,
  usePull,
  useSession,
  useSyncSession,
} from '../lib/queries';
import { markDrifted, useViewedFiles } from '../lib/viewed';

function scrollToDraft(draft: DraftCommentDto): void {
  const key = `${draft.filePath}:${draft.side}:${draft.line}`;
  const el = document.querySelector(`[data-anchor="${key.replace(/"/g, '\\"')}"]`);
  if (el instanceof HTMLElement) {
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('rd-flash');
    setTimeout(() => el.classList.remove('rd-flash'), 1700);
  }
}

export default function Review(): JSX.Element {
  const { sessionId = '' } = useParams();
  const session = useSession(sessionId);
  const connection = useConnection();
  const repositoryId = session.data?.repositoryId ?? '';
  const prNumber = session.data?.prNumber ?? 0;
  const pull = usePull(repositoryId, prNumber, Boolean(session.data));

  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string): void => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const { selection, clear, handleLineClick } = useSelection(showToast);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [reanchorId, setReanchorId] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const { viewed, toggle } = useViewedFiles(sessionId);
  const createComment = useCreateComment(sessionId);
  const patchComment = usePatchComment(sessionId);
  const deleteComment = useDeleteComment(sessionId);
  const syncSession = useSyncSession(sessionId);
  const publish = usePublishSession(sessionId);

  const files = useMemo(() => pull.data?.files ?? [], [pull.data]);
  const drafts = session.data?.comments ?? [];
  const editable = session.data?.status === 'DRAFT';
  const drifted = Boolean(pull.data && session.data && pull.data.headSha !== session.data.headSha);

  useEffect(() => {
    if (session.data && pull.data) markDrifted(sessionId, drifted);
  }, [sessionId, drifted, session.data, pull.data]);

  useEffect(() => {
    if (!activePath && files.length > 0) setActivePath(files[0].path);
  }, [files, activePath]);

  // Keyboard: j/k next/prev file, n/p next/prev draft (§9.2).
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable) return;
      if (e.key === 'j' || e.key === 'k') {
        const idx = files.findIndex((f) => f.path === activePath);
        const next = e.key === 'j' ? Math.min(idx + 1, files.length - 1) : Math.max(idx - 1, 0);
        if (files[next]) setActivePath(files[next].path);
      }
      if ((e.key === 'n' || e.key === 'p') && drafts.length > 0) {
        const sorted = [...drafts].sort(
          (a, b) => a.filePath.localeCompare(b.filePath) || a.line - b.line,
        );
        const key = (d: DraftCommentDto): string => `${d.filePath}:${d.line}`;
        const current = sorted.findIndex((d) => activePath === d.filePath);
        const nextIdx =
          e.key === 'n'
            ? (current + 1) % sorted.length
            : (current - 1 + sorted.length) % sorted.length;
        const d = sorted[nextIdx];
        setActivePath(d.filePath);
        setTimeout(() => scrollToDraft(d), 80);
        void key;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [files, activePath, drafts]);

  if (session.isLoading) return <Spinner label="Loading session…" />;
  if (session.isError) return <ErrorBox error={session.error} onRetry={() => session.refetch()} />;
  if (!session.data) return <ErrorBox error={new Error('Session not found')} />;

  const s = session.data;
  const activeFile = files.find((f) => f.path === activePath) ?? null;
  const activeDrafts = drafts.filter((d) => d.filePath === activePath);

  const onLineClickWrapped = (row: Parameters<typeof handleLineClick>[1], shiftKey: boolean): void => {
    if (!activePath) return;
    if (reanchorId) {
      // Re-anchor mode: the next selected line becomes the draft's new anchor.
      const anchor = (() => {
        if (row.type === 'add' || row.type === 'context')
          return row.newLine != null ? { side: 'RIGHT' as const, line: row.newLine } : null;
        if (row.type === 'del') return row.oldLine != null ? { side: 'LEFT' as const, line: row.oldLine } : null;
        return null;
      })();
      if (!anchor) return;
      patchComment.mutate(
        { id: reanchorId, filePath: activePath, side: anchor.side, line: anchor.line, startLine: null },
        {
          onSuccess: () => showToast('Comment re-anchored.'),
          onError: (e) => showToast(`Re-anchor failed: ${e.message}`),
        },
      );
      setReanchorId(null);
      return;
    }
    handleLineClick(activePath, row, shiftKey);
  };

  const saveDraft = (body: string, severity: Severity): void => {
    if (!selection) return;
    createComment.mutate(
      {
        filePath: selection.filePath,
        side: selection.side,
        line: selection.line,
        startLine: selection.startLine,
        body,
        severity,
      },
      { onError: (e) => showToast(`Could not save draft: ${e.message}`) },
    );
    clear();
  };

  const doSync = (): void => {
    syncSession.mutate(undefined, {
      onSuccess: (r) => {
        markDrifted(sessionId, false);
        if (!r.headShaChanged) showToast('Already up to date with GitHub.');
        else if (r.orphanedCommentIds.length > 0)
          showToast(`Synced to new head — ${r.orphanedCommentIds.length} draft(s) orphaned.`);
        else showToast('Synced to new head. All drafts still anchored.');
      },
      onError: (e) => showToast(`Sync failed: ${e.message}`),
    });
  };

  const doPublish = async (summaryBody: string, verdict: Verdict): Promise<void> => {
    try {
      await api.patchSession(sessionId, { summaryBody, verdict });
      publish.mutate(s.headSha, {
        onSuccess: () => {
          setPublishOpen(false);
          showToast('Review published to GitHub 🎉');
        },
      });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to save summary');
    }
  };

  return (
    <div className="flex h-[calc(100vh-49px)] flex-col">
      {/* Header */}
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <p className="truncate font-medium">
            <Link to={`/repos/${s.repositoryId}`} className="text-blue-600 hover:underline">
              {s.repoOwner}/{s.repoName}
            </Link>{' '}
            #{s.prNumber} “{s.prTitle}”
          </p>
          <p className="font-mono text-xs text-slate-500">
            {s.prAuthor} · {s.baseRef} ← {s.headRef} · {s.headSha.slice(0, 7)}
          </p>
        </div>
        <StatusChip status={s.status} />
        {drifted && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            PR updated — sync recommended
          </span>
        )}
        {reanchorId && (
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Re-anchor mode: click a line number…{' '}
            <button onClick={() => setReanchorId(null)} className="underline">
              cancel
            </button>
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {editable && (
            <button
              onClick={doSync}
              disabled={syncSession.isPending}
              className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {syncSession.isPending ? 'Syncing…' : 'Sync'}
            </button>
          )}
          {editable && (
            <button
              onClick={() => setPublishOpen(true)}
              className="rounded-md bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Publish review ▸
            </button>
          )}
          {s.status === 'PUBLISHED' && s.githubReviewId && (
            <span className="text-xs text-slate-500">published as review {s.githubReviewId}</span>
          )}
        </div>
      </header>

      {toast && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-1.5 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
          {toast}
        </div>
      )}
      {pull.data?.truncated && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          This PR is too large ({pull.data.totalFiles} files) — diffs are hidden and commenting is disabled.
        </div>
      )}

      {/* Three-pane layout */}
      <div className="flex min-h-0 flex-1">
        <aside className="w-64 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {pull.isLoading ? (
            <Spinner label="Loading files…" />
          ) : pull.isError ? (
            <ErrorBox error={pull.error} onRetry={() => pull.refetch()} />
          ) : (
            <FileTree
              files={files}
              activePath={activePath}
              drafts={drafts}
              viewed={viewed}
              onSelect={(p) => {
                setActivePath(p);
                clear();
              }}
              onToggleViewed={toggle}
            />
          )}
        </aside>

        <section className="min-w-0 flex-1 overflow-y-auto bg-white dark:bg-slate-950">
          {pull.isLoading ? (
            <Spinner label="Loading diff…" />
          ) : activeFile ? (
            <DiffViewer
              file={activeFile}
              drafts={activeDrafts}
              selection={selection}
              editable={Boolean(editable)}
              reanchorActive={Boolean(reanchorId)}
              onLineClick={onLineClickWrapped}
              onSaveDraft={saveDraft}
              onCancelCompose={clear}
              composerBusy={createComment.isPending}
              onEditDraft={(id, body, severity) => patchComment.mutate({ id, body, severity })}
              onDeleteDraft={(id) => deleteComment.mutate(id)}
              onReanchorDraft={(id) => {
                setReanchorId(id);
                showToast('Click a line number to set the new anchor.');
              }}
            />
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">Select a file to view its diff.</div>
          )}
        </section>

        <aside className="w-80 shrink-0 border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <p className="border-b border-slate-200 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800">
            Drafts ({drafts.length})
          </p>
          <DraftsPanel
            drafts={drafts}
            editable={Boolean(editable)}
            onNavigate={(d) => {
              setActivePath(d.filePath);
              setTimeout(() => scrollToDraft(d), 80);
            }}
            onReanchor={(id) => {
              setReanchorId(id);
              showToast('Click a line number in the diff to set the new anchor.');
            }}
          />
        </aside>
      </div>

      {publishOpen && (
        <PublishModal
          session={s}
          connectionLogin={connection.data?.login}
          liveHeadSha={pull.data?.headSha}
          publishing={publish.isPending}
          publishError={publish.error ?? undefined}
          onPublish={(summary, verdict) => void doPublish(summary, verdict)}
          onClose={() => {
            setPublishOpen(false);
            publish.reset();
          }}
        />
      )}
    </div>
  );
}
