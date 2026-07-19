import { useCallback, useState } from 'react';
import type { DiffRow, Side } from '@reviewdeck/shared';

export interface Selection {
  filePath: string;
  side: Side;
  /** null for single-line selections */
  startLine: number | null;
  line: number;
}

/** GitHub anchor rule (§10.3): add/context → RIGHT@newLine, del → LEFT@oldLine. */
export function anchorForRow(row: DiffRow): { side: Side; line: number } | null {
  if (row.type === 'add' || row.type === 'context') {
    return row.newLine != null ? { side: 'RIGHT', line: row.newLine } : null;
  }
  if (row.type === 'del') {
    return row.oldLine != null ? { side: 'LEFT', line: row.oldLine } : null;
  }
  return null;
}

export function useSelection(onHint: (msg: string) => void): {
  selection: Selection | null;
  clear: () => void;
  handleLineClick: (filePath: string, row: DiffRow, shiftKey: boolean) => void;
} {
  const [selection, setSelection] = useState<Selection | null>(null);

  const handleLineClick = useCallback(
    (filePath: string, row: DiffRow, shiftKey: boolean) => {
      const anchor = anchorForRow(row);
      if (!anchor) return;
      setSelection((prev) => {
        if (shiftKey && prev && prev.filePath === filePath) {
          if (prev.side !== anchor.side) {
            // Drag/shift across sides: clamp to the side of the last-selected row.
            onHint('Selection can’t cross diff sides — clamped to the new side.');
            return { filePath, side: anchor.side, startLine: null, line: anchor.line };
          }
          const lines = [prev.startLine ?? prev.line, prev.line, anchor.line];
          const start = Math.min(...lines);
          const end = Math.max(...lines);
          return start === end
            ? { filePath, side: anchor.side, startLine: null, line: end }
            : { filePath, side: anchor.side, startLine: start, line: end };
        }
        return { filePath, side: anchor.side, startLine: null, line: anchor.line };
      });
    },
    [onHint],
  );

  return { selection, clear: () => setSelection(null), handleLineClick };
}

export function rowInSelection(filePath: string, row: DiffRow, sel: Selection | null): boolean {
  if (!sel || sel.filePath !== filePath) return false;
  const anchor = anchorForRow(row);
  if (!anchor || anchor.side !== sel.side) return false;
  const start = sel.startLine ?? sel.line;
  return anchor.line >= start && anchor.line <= sel.line;
}
