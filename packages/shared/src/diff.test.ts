import { describe, expect, it } from 'vitest';
import { allRows, findRow, parsePatch, validateAnchor } from './diff';

const SIMPLE = `@@ -1,4 +1,5 @@
 const a = 1;
-const b = 2;
+const b = 20;
+const c = 3;
 export default a;
 // end`;

const MULTI_HUNK = `@@ -10,3 +10,4 @@ function f() {
 line ten
+inserted eleven
 line eleven
 line twelve
@@ -40,4 +41,3 @@ function g() {
 forty
-forty one
-forty two
+forty one and two
 forty three`;

const NO_NEWLINE = `@@ -1,2 +1,2 @@
 keep
-old last
\\ No newline at end of file
+new last
\\ No newline at end of file`;

describe('parsePatch', () => {
  it('computes old/new line numbers for adds, dels and context', () => {
    const parsed = parsePatch(SIMPLE);
    expect(parsed.hunks).toHaveLength(1);
    const rows = allRows(parsed);
    expect(rows).toEqual([
      expect.objectContaining({ type: 'context', oldLine: 1, newLine: 1, content: 'const a = 1;' }),
      expect.objectContaining({ type: 'del', oldLine: 2, content: 'const b = 2;' }),
      expect.objectContaining({ type: 'add', newLine: 2, content: 'const b = 20;' }),
      expect.objectContaining({ type: 'add', newLine: 3, content: 'const c = 3;' }),
      expect.objectContaining({ type: 'context', oldLine: 3, newLine: 4 }),
      expect.objectContaining({ type: 'context', oldLine: 4, newLine: 5 }),
    ]);
  });

  it('handles multiple hunks with independent numbering', () => {
    const parsed = parsePatch(MULTI_HUNK);
    expect(parsed.hunks).toHaveLength(2);
    expect(parsed.hunks[0]).toMatchObject({ oldStart: 10, oldCount: 3, newStart: 10, newCount: 4 });
    expect(parsed.hunks[1]).toMatchObject({ oldStart: 40, oldCount: 4, newStart: 41, newCount: 3 });
    const rows = allRows(parsed);
    expect(rows.find((r) => r.content === 'inserted eleven')).toMatchObject({ type: 'add', newLine: 11 });
    expect(rows.find((r) => r.content === 'forty two')).toMatchObject({ type: 'del', oldLine: 42 });
    expect(rows.find((r) => r.content === 'forty one and two')).toMatchObject({ type: 'add', newLine: 42 });
    expect(rows.find((r) => r.content === 'forty three')).toMatchObject({ oldLine: 43, newLine: 43 });
  });

  it('handles a single hunk starting at line 1 with count omitted', () => {
    const parsed = parsePatch(`@@ -1 +1 @@
-only old
+only new`);
    expect(parsed.hunks[0]).toMatchObject({ oldStart: 1, oldCount: 1, newStart: 1, newCount: 1 });
    expect(findRow(parsed, 'LEFT', 1)).toMatchObject({ type: 'del', content: 'only old' });
    expect(findRow(parsed, 'RIGHT', 1)).toMatchObject({ type: 'add', content: 'only new' });
  });

  it('attaches the no-newline-at-eof marker to the preceding row', () => {
    const parsed = parsePatch(NO_NEWLINE);
    const rows = allRows(parsed);
    expect(rows.find((r) => r.content === 'old last')?.noNewlineAtEof).toBe(true);
    expect(rows.find((r) => r.content === 'new last')?.noNewlineAtEof).toBe(true);
    expect(rows.find((r) => r.content === 'keep')?.noNewlineAtEof).toBeUndefined();
  });

  it('returns no hunks for empty input', () => {
    expect(parsePatch('').hunks).toHaveLength(0);
  });
});

describe('findRow / validateAnchor', () => {
  const parsed = parsePatch(SIMPLE);

  it('anchors RIGHT to added and context rows by new line number', () => {
    expect(findRow(parsed, 'RIGHT', 2)).toMatchObject({ type: 'add', content: 'const b = 20;' });
    expect(findRow(parsed, 'RIGHT', 4)).toMatchObject({ type: 'context' });
  });

  it('anchors LEFT only to deleted rows by old line number', () => {
    expect(findRow(parsed, 'LEFT', 2)).toMatchObject({ type: 'del', content: 'const b = 2;' });
    expect(findRow(parsed, 'LEFT', 1)).toBeUndefined(); // context row is not a LEFT anchor
  });

  it('rejects anchors outside the diff', () => {
    expect(findRow(parsed, 'RIGHT', 99)).toBeUndefined();
    expect(validateAnchor(parsed, 'RIGHT', 99)).toBe(false);
  });

  it('validates multi-line ranges (start < end, both endpoints present)', () => {
    expect(validateAnchor(parsed, 'RIGHT', 3, 2)).toBe(true);
    expect(validateAnchor(parsed, 'RIGHT', 2, 3)).toBe(false); // inverted
    expect(validateAnchor(parsed, 'RIGHT', 3, 3)).toBe(false); // equal is not multi-line
    expect(validateAnchor(parsed, 'RIGHT', 5, 99)).toBe(false); // missing start
  });

  it('detects orphaning when a new patch drops the anchor', () => {
    const newPatch = parsePatch(`@@ -1,3 +1,3 @@
 const a = 1;
-const b = 20;
+const b = 21;
 export default a;`);
    // Draft anchored RIGHT line 3 ("const c = 3;") no longer exists.
    expect(validateAnchor(newPatch, 'RIGHT', 3)).toBe(true); // line 3 still exists (context)
    expect(validateAnchor(newPatch, 'RIGHT', 5)).toBe(false); // old line 5 gone
    expect(validateAnchor(newPatch, 'LEFT', 2)).toBe(true); // del row remains at old line 2
  });
});
