import { useState } from 'react';
import type { DraftCommentDto } from '@reviewdeck/shared';
import { CommentStatusBadge, SeverityChip } from '../../components/ui';
import Composer from './Composer';

export interface DraftCardProps {
  draft: DraftCommentDto;
  editable: boolean;
  onEdit: (body: string, severity: DraftCommentDto['severity']) => void;
  onDelete: () => void;
  onReanchor?: () => void;
}

export default function DraftCard({ draft, editable, onEdit, onDelete, onReanchor }: DraftCardProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const firstLine = draft.body.split('\n')[0];

  if (editing) {
    return (
      <Composer
        initialBody={draft.body}
        initialSeverity={draft.severity}
        onSave={(body, severity) => {
          onEdit(body, severity);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div
      className="border-y border-slate-200 bg-slate-50 px-3 py-2 font-sans dark:border-slate-700 dark:bg-slate-900"
      data-draft-id={draft.id}
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 text-left text-sm"
      >
        <SeverityChip severity={draft.severity} small />
        <CommentStatusBadge status={draft.status} />
        <span className={expanded ? 'font-medium' : 'truncate text-slate-600 dark:text-slate-300'}>
          {expanded ? '' : firstLine}
        </span>
        <span className="ml-auto text-xs text-slate-400">{expanded ? '▲' : '▼'}</span>
      </button>
      {expanded && (
        <div className="mt-2 space-y-2">
          <p className="whitespace-pre-wrap text-sm">{draft.body}</p>
          {draft.failReason && (
            <p className="rounded bg-rose-50 p-2 text-xs text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              Publish failed: {draft.failReason}
            </p>
          )}
          {draft.status === 'ORPHANED' && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              This comment's anchor no longer exists in the diff. It will be excluded from publishing until
              re-anchored.
            </p>
          )}
          {editable && (
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(true)}
                className="rounded border border-slate-300 px-2 py-0.5 text-xs dark:border-slate-600"
              >
                Edit
              </button>
              <button
                onClick={onDelete}
                className="rounded border border-rose-300 px-2 py-0.5 text-xs text-rose-600 dark:border-rose-800"
              >
                Delete
              </button>
              {draft.status === 'ORPHANED' && onReanchor && (
                <button
                  onClick={onReanchor}
                  className="rounded border border-amber-400 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300"
                >
                  Re-anchor
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
