import { useMemo } from 'react';
import type { DraftCommentDto } from '@reviewdeck/shared';
import { CommentStatusBadge, SeverityChip } from '../../components/ui';

export interface DraftsPanelProps {
  drafts: DraftCommentDto[];
  onNavigate: (draft: DraftCommentDto) => void;
  onReanchor: (id: string) => void;
  editable: boolean;
}

export default function DraftsPanel({ drafts, onNavigate, onReanchor, editable }: DraftsPanelProps): JSX.Element {
  const byFile = useMemo(() => {
    const map = new Map<string, DraftCommentDto[]>();
    for (const d of drafts) {
      const list = map.get(d.filePath) ?? [];
      list.push(d);
      map.set(d.filePath, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [drafts]);

  if (drafts.length === 0) {
    return (
      <div className="p-4 text-sm text-slate-500">
        No drafts yet. Click a line number in the diff to write your first comment.
      </div>
    );
  }

  return (
    <div className="h-full space-y-3 overflow-y-auto p-2">
      {byFile.map(([path, fileDrafts]) => (
        <div key={path}>
          <p className="truncate px-1 text-[11px] font-semibold text-slate-500" title={path}>
            {path}
          </p>
          <ul className="mt-1 space-y-1">
            {fileDrafts
              .sort((a, b) => a.line - b.line)
              .map((d) => (
                <li key={d.id}>
                  <button
                    onClick={() => onNavigate(d)}
                    className="w-full rounded-md border border-slate-200 bg-white p-2 text-left text-xs hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="flex items-center gap-1.5">
                      <SeverityChip severity={d.severity} small />
                      <CommentStatusBadge status={d.status} />
                      {d.status === 'ORPHANED' && <span title="Anchor lost">🔗✂</span>}
                      <span className="ml-auto font-mono text-[10px] text-slate-400">
                        {d.startLine != null ? `${d.startLine}–${d.line}` : d.line}:{d.side === 'LEFT' ? 'L' : 'R'}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-slate-600 dark:text-slate-300">
                      {d.body.split('\n')[0]}
                    </span>
                  </button>
                  {editable && d.status === 'ORPHANED' && (
                    <button
                      onClick={() => onReanchor(d.id)}
                      className="mt-0.5 w-full rounded border border-amber-400 px-2 py-0.5 text-[11px] text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950"
                    >
                      Re-anchor…
                    </button>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
