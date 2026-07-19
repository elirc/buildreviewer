import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DiffRow, PullFileDto } from '@reviewdeck/shared';
import DiffViewer from './DiffViewer';
import { anchorForRow, rowInSelection } from './useSelection';

const FILE: PullFileDto = {
  path: 'src/app.ts',
  status: 'modified',
  additions: 2,
  deletions: 1,
  patch: `@@ -1,3 +1,4 @@
 const a = 1;
-const b = 2;
+const b = 20;
+const c = 3;
 export default a;`,
};

function renderViewer(overrides: Partial<Parameters<typeof DiffViewer>[0]> = {}): {
  onLineClick: ReturnType<typeof vi.fn>;
} {
  const onLineClick = vi.fn();
  render(
    <DiffViewer
      file={FILE}
      drafts={[]}
      selection={null}
      editable
      onLineClick={onLineClick}
      onSaveDraft={vi.fn()}
      onCancelCompose={vi.fn()}
      onEditDraft={vi.fn()}
      onDeleteDraft={vi.fn()}
      {...overrides}
    />,
  );
  return { onLineClick };
}

describe('DiffViewer anchoring', () => {
  it('renders rows with correct old/new line numbers', () => {
    renderViewer();
    expect(screen.getByText('const b = 2;')).toBeInTheDocument();
    expect(screen.getByText('const b = 20;')).toBeInTheDocument();
    // deleted row anchors LEFT at old line 2
    const delRow = screen.getByText('const b = 2;').closest('[data-anchor]');
    expect(delRow).toHaveAttribute('data-anchor', 'src/app.ts:LEFT:2');
    // added row anchors RIGHT at new line 2
    const addRow = screen.getByText('const b = 20;').closest('[data-anchor]');
    expect(addRow).toHaveAttribute('data-anchor', 'src/app.ts:RIGHT:2');
    // context row anchors RIGHT at its new line
    const ctxRow = screen.getByText('const a = 1;').closest('[data-anchor]');
    expect(ctxRow).toHaveAttribute('data-anchor', 'src/app.ts:RIGHT:1');
  });

  it('reports the clicked row to the selection handler', async () => {
    const { onLineClick } = renderViewer();
    const addRow = screen.getByText('const c = 3;').closest('[data-anchor]') as HTMLElement;
    await userEvent.click(addRow.querySelector('button')!);
    expect(onLineClick).toHaveBeenCalledTimes(1);
    const [row] = onLineClick.mock.calls[0] as [DiffRow, boolean];
    expect(row).toMatchObject({ type: 'add', newLine: 3 });
  });

  it('disables commenting when a file has no patch', () => {
    render(
      <DiffViewer
        file={{ ...FILE, patch: undefined }}
        drafts={[]}
        selection={null}
        editable
        onLineClick={vi.fn()}
        onSaveDraft={vi.fn()}
        onCancelCompose={vi.fn()}
        onEditDraft={vi.fn()}
        onDeleteDraft={vi.fn()}
      />,
    );
    expect(screen.getByText(/diff unavailable/i)).toBeInTheDocument();
  });

  it('shows the composer under the selection end row', () => {
    renderViewer({
      selection: { filePath: 'src/app.ts', side: 'RIGHT', startLine: null, line: 2 },
    });
    expect(screen.getByTestId('composer')).toBeInTheDocument();
    expect(screen.getByText('Line 2 (RIGHT)')).toBeInTheDocument();
  });
});

describe('anchorForRow / rowInSelection', () => {
  it('maps row types to GitHub sides', () => {
    expect(anchorForRow({ type: 'add', newLine: 5, content: '' })).toEqual({ side: 'RIGHT', line: 5 });
    expect(anchorForRow({ type: 'context', oldLine: 4, newLine: 5, content: '' })).toEqual({
      side: 'RIGHT',
      line: 5,
    });
    expect(anchorForRow({ type: 'del', oldLine: 9, content: '' })).toEqual({ side: 'LEFT', line: 9 });
    expect(anchorForRow({ type: 'hunk', content: '@@' })).toBeNull();
  });

  it('detects rows inside a multi-line selection on one side only', () => {
    const sel = { filePath: 'f', side: 'RIGHT' as const, startLine: 2, line: 4 };
    expect(rowInSelection('f', { type: 'add', newLine: 3, content: '' }, sel)).toBe(true);
    expect(rowInSelection('f', { type: 'add', newLine: 5, content: '' }, sel)).toBe(false);
    expect(rowInSelection('f', { type: 'del', oldLine: 3, content: '' }, sel)).toBe(false);
    expect(rowInSelection('other', { type: 'add', newLine: 3, content: '' }, sel)).toBe(false);
  });
});
