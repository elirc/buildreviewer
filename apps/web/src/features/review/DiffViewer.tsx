import { useEffect, useMemo, useState } from 'react';
import {
  parsePatch,
  type DiffRow,
  type DraftCommentDto,
  type PullFileDto,
  type Severity,
} from '@reviewdeck/shared';
import { languageForPath, loadHighlighter } from '../../lib/highlight';
import Composer from './Composer';
import DraftCard from './DraftCard';
import { anchorForRow, rowInSelection, type Selection } from './useSelection';

type Hljs = Awaited<ReturnType<typeof loadHighlighter>>;

function RowContent({ content, lang, hljs }: { content: string; lang?: string; hljs: Hljs | null }): JSX.Element {
  const html = useMemo(() => {
    if (!hljs || !lang || content.length > 2000) return null;
    try {
      return hljs.highlight(content, { language: lang, ignoreIllegals: true }).value;
    } catch {
      return null;
    }
  }, [content, lang, hljs]);
  if (html != null) {
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span>{content}</span>;
}

export interface DiffViewerProps {
  file: PullFileDto;
  drafts: DraftCommentDto[];
  selection: Selection | null;
  editable: boolean;
  reanchorActive?: boolean;
  onLineClick: (row: DiffRow, shiftKey: boolean) => void;
  onSaveDraft: (body: string, severity: Severity) => void;
  onCancelCompose: () => void;
  composerBusy?: boolean;
  onEditDraft: (id: string, body: string, severity: Severity) => void;
  onDeleteDraft: (id: string) => void;
  onReanchorDraft?: (id: string) => void;
}

const ROW_BG: Record<string, string> = {
  add: 'bg-emerald-50 dark:bg-emerald-950/40',
  del: 'bg-rose-50 dark:bg-rose-950/40',
  context: '',
  hunk: 'bg-slate-100 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400',
};

export default function DiffViewer(props: DiffViewerProps): JSX.Element {
  const { file, drafts, selection, editable } = props;
  const [hljs, setHljs] = useState<Hljs | null>(null);
  const lang = languageForPath(file.path);

  useEffect(() => {
    let alive = true;
    void loadHighlighter().then((h) => {
      if (alive) setHljs(h);
    });
    return () => {
      alive = false;
    };
  }, []);

  const parsed = useMemo(() => (file.patch ? parsePatch(file.patch) : null), [file.patch]);

  if (!parsed) {
    return (
      <div className="m-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
        Diff unavailable for <span className="font-mono">{file.path}</span> (binary file or diff too large).
        Commenting is disabled for this file.
      </div>
    );
  }

  const draftsForRow = (row: DiffRow): DraftCommentDto[] => {
    const anchor = anchorForRow(row);
    if (!anchor) return [];
    return drafts.filter((d) => d.side === anchor.side && d.line === anchor.line);
  };

  const isComposerRow = (row: DiffRow): boolean => {
    if (!selection || selection.filePath !== file.path) return false;
    const anchor = anchorForRow(row);
    return anchor !== null && anchor.side === selection.side && anchor.line === selection.line;
  };

  let rowIndex = 0;
  return (
    <div className="overflow-x-auto font-mono text-xs leading-5" data-testid={`diff-${file.path}`}>
      {parsed.hunks.map((hunk, hi) => (
        <div key={hi}>
          {hunk.rows.map((row) => {
            const key = rowIndex++;
            if (row.type === 'hunk') {
              return (
                <div key={key} className={`px-3 py-1 ${ROW_BG.hunk}`}>
                  {row.content}
                </div>
              );
            }
            const anchor = anchorForRow(row);
            const rowDrafts = draftsForRow(row);
            const selected = rowInSelection(file.path, row, selection);
            const marker = row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' ';
            return (
              <div key={key} data-anchor={anchor ? `${file.path}:${anchor.side}:${anchor.line}` : undefined}>
                <div
                  className={`flex ${ROW_BG[row.type]} ${selected ? 'ring-1 ring-inset ring-blue-400 bg-blue-100/60 dark:bg-blue-900/40' : ''}`}
                >
                  <button
                    onClick={(e) => editable && props.onLineClick(row, e.shiftKey)}
                    disabled={!editable}
                    title={editable ? 'Click to comment; shift-click to extend selection' : undefined}
                    className={`flex w-20 shrink-0 select-none justify-between px-1 text-right text-slate-400 ${
                      editable ? 'cursor-pointer hover:bg-blue-200/60 hover:text-blue-700 dark:hover:bg-blue-800/40' : ''
                    }`}
                  >
                    <span className="w-9 text-right">{row.oldLine ?? ''}</span>
                    <span className="w-9 text-right">{row.newLine ?? ''}</span>
                  </button>
                  <span className="w-5 shrink-0 select-none text-center text-slate-400">
                    {rowDrafts.length > 0 ? '💬' : marker}
                  </span>
                  <span className="whitespace-pre-wrap break-all pr-3">
                    <RowContent content={row.content} lang={lang} hljs={hljs} />
                  </span>
                </div>
                {rowDrafts.map((d) => (
                  <DraftCard
                    key={d.id}
                    draft={d}
                    editable={editable}
                    onEdit={(body, severity) => props.onEditDraft(d.id, body, severity)}
                    onDelete={() => props.onDeleteDraft(d.id)}
                    onReanchor={props.onReanchorDraft ? () => props.onReanchorDraft?.(d.id) : undefined}
                  />
                ))}
                {isComposerRow(row) && !props.reanchorActive && (
                  <Composer
                    contextLabel={
                      selection?.startLine != null
                        ? `Lines ${selection.startLine}–${selection.line} (${selection.side})`
                        : `Line ${selection?.line} (${selection?.side})`
                    }
                    busy={props.composerBusy}
                    onSave={props.onSaveDraft}
                    onCancel={props.onCancelCompose}
                  />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
