import { useEffect, useRef, useState } from 'react';
import { SEVERITIES, type Severity } from '@reviewdeck/shared';
import { SEVERITY_STYLES } from '../../components/ui';

export interface ComposerProps {
  initialBody?: string;
  initialSeverity?: Severity;
  busy?: boolean;
  contextLabel?: string;
  onSave: (body: string, severity: Severity) => void;
  onCancel: () => void;
}

export default function Composer({
  initialBody = '',
  initialSeverity = 'SUGGESTION',
  busy,
  contextLabel,
  onSave,
  onCancel,
}: ComposerProps): JSX.Element {
  const [body, setBody] = useState(initialBody);
  const [severity, setSeverity] = useState<Severity>(initialSeverity);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const save = (): void => {
    if (body.trim()) onSave(body.trim(), severity);
  };

  return (
    <div
      className="border-y border-blue-200 bg-blue-50/60 p-3 font-sans dark:border-blue-900 dark:bg-blue-950/40"
      data-testid="composer"
    >
      {contextLabel && <p className="mb-2 text-xs text-slate-500">{contextLabel}</p>}
      <textarea
        ref={ref}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            save();
          }
          if (e.key === 'Escape') onCancel();
        }}
        placeholder="Write a draft comment (markdown supported)…"
        rows={3}
        className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Severity">
        {SEVERITIES.map((s) => {
          const style = SEVERITY_STYLES[s];
          const active = severity === s;
          return (
            <button
              key={s}
              role="radio"
              aria-checked={active}
              onClick={() => setSeverity(s)}
              className={`rounded-full px-2 py-0.5 text-xs font-medium transition ${
                active
                  ? style.chip
                  : 'bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {style.icon} {style.label}
            </button>
          );
        })}
        <span className="ml-auto flex gap-2">
          <button
            onClick={onCancel}
            className="rounded-md border border-slate-300 px-3 py-1 text-xs dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={busy || !body.trim()}
            title="Cmd/Ctrl+Enter"
            className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save draft'}
          </button>
        </span>
      </div>
    </div>
  );
}
