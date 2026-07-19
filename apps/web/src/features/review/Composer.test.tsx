import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Composer from './Composer';

describe('Composer', () => {
  it('saves the body with the chosen severity', async () => {
    const onSave = vi.fn();
    render(<Composer onSave={onSave} onCancel={() => {}} />);
    await userEvent.type(screen.getByPlaceholderText(/draft comment/i), 'Rename this variable');
    await userEvent.click(screen.getByRole('radio', { name: /nitpick/i }));
    await userEvent.click(screen.getByRole('button', { name: /save draft/i }));
    expect(onSave).toHaveBeenCalledWith('Rename this variable', 'NITPICK');
  });

  it('defaults to SUGGESTION severity', async () => {
    const onSave = vi.fn();
    render(<Composer onSave={onSave} onCancel={() => {}} />);
    await userEvent.type(screen.getByPlaceholderText(/draft comment/i), 'Consider a map here');
    await userEvent.click(screen.getByRole('button', { name: /save draft/i }));
    expect(onSave).toHaveBeenCalledWith('Consider a map here', 'SUGGESTION');
  });

  it('saves with Ctrl+Enter', async () => {
    const onSave = vi.fn();
    render(<Composer onSave={onSave} onCancel={() => {}} />);
    const box = screen.getByPlaceholderText(/draft comment/i);
    await userEvent.type(box, 'Ship it');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSave).toHaveBeenCalledWith('Ship it', 'SUGGESTION');
  });

  it('disables save when the body is empty', () => {
    render(<Composer onSave={vi.fn()} onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: /save draft/i })).toBeDisabled();
  });

  it('cancels with Escape', async () => {
    const onCancel = vi.fn();
    render(<Composer onSave={vi.fn()} onCancel={onCancel} />);
    await userEvent.type(screen.getByPlaceholderText(/draft comment/i), '{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});
