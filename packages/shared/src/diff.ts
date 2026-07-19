import type { Side } from './enums';

export type DiffRowType = 'add' | 'del' | 'context' | 'hunk';

export interface DiffRow {
  type: DiffRowType;
  /** Line number in the old (LEFT) file. Set for del/context rows. */
  oldLine?: number;
  /** Line number in the new (RIGHT) file. Set for add/context rows. */
  newLine?: number;
  /** Row text without the leading +/-/space marker; hunk rows carry the full header. */
  content: string;
  /** True when a "\ No newline at end of file" marker followed this row. */
  noNewlineAtEof?: boolean;
}

export interface DiffHunk {
  header: string;
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  rows: DiffRow[];
}

export interface ParsedPatch {
  hunks: DiffHunk[];
}

const HUNK_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/;

/**
 * Parse a GitHub `patch` string (unified diff without file headers) into hunks
 * of typed rows with old/new line numbers. Pure function — used by the web app
 * for rendering and by the API for anchor validation.
 */
export function parsePatch(patch: string): ParsedPatch {
  const hunks: DiffHunk[] = [];
  let current: DiffHunk | null = null;
  let oldLine = 0;
  let newLine = 0;

  const lines = patch.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const m = HUNK_RE.exec(raw);
    if (m) {
      current = {
        header: raw,
        oldStart: parseInt(m[1], 10),
        oldCount: m[2] === undefined ? 1 : parseInt(m[2], 10),
        newStart: parseInt(m[3], 10),
        newCount: m[4] === undefined ? 1 : parseInt(m[4], 10),
        rows: [{ type: 'hunk', content: raw }],
      };
      hunks.push(current);
      oldLine = current.oldStart;
      newLine = current.newStart;
      continue;
    }
    if (!current) continue; // tolerate leading junk
    if (raw.startsWith('\\')) {
      // "\ No newline at end of file" — annotate the previous real row
      const prev = [...current.rows].reverse().find((r) => r.type !== 'hunk');
      if (prev) prev.noNewlineAtEof = true;
      continue;
    }
    if (raw.startsWith('+')) {
      current.rows.push({ type: 'add', newLine: newLine++, content: raw.slice(1) });
    } else if (raw.startsWith('-')) {
      current.rows.push({ type: 'del', oldLine: oldLine++, content: raw.slice(1) });
    } else if (raw.startsWith(' ') || raw === '') {
      // An empty string in the final position is the artifact of splitting a
      // trailing "\n" — skip it. Elsewhere, tools sometimes strip the single
      // space marker from empty context lines, so treat "" as context.
      if (raw === '' && i === lines.length - 1) continue;
      current.rows.push({
        type: 'context',
        oldLine: oldLine++,
        newLine: newLine++,
        content: raw.slice(1),
      });
    }
  }
  return hunks.length ? { hunks } : { hunks: [] };
}

/** All non-header rows of a parsed patch, in order. */
export function allRows(parsed: ParsedPatch): DiffRow[] {
  return parsed.hunks.flatMap((h) => h.rows.filter((r) => r.type !== 'hunk'));
}

/**
 * Find the row a comment anchor refers to, using GitHub side semantics:
 * RIGHT matches added/context rows by new line number, LEFT matches deleted
 * rows by old line number.
 */
export function findRow(parsed: ParsedPatch, side: Side, line: number): DiffRow | undefined {
  for (const row of allRows(parsed)) {
    if (side === 'RIGHT' && (row.type === 'add' || row.type === 'context') && row.newLine === line) {
      return row;
    }
    if (side === 'LEFT' && row.type === 'del' && row.oldLine === line) {
      return row;
    }
  }
  return undefined;
}

/**
 * Validate that a (possibly multi-line) anchor exists in the patch.
 * Both endpoints of the range must resolve on the given side, and for
 * multi-line anchors startLine must be strictly less than line.
 */
export function validateAnchor(
  parsed: ParsedPatch,
  side: Side,
  line: number,
  startLine?: number | null,
): boolean {
  if (startLine != null) {
    if (startLine >= line) return false;
    if (!findRow(parsed, side, startLine)) return false;
  }
  return findRow(parsed, side, line) !== undefined;
}
