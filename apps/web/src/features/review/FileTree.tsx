import { useMemo } from 'react';
import type { DraftCommentDto, PullFileDto } from '@reviewdeck/shared';

export interface FileTreeProps {
  files: PullFileDto[];
  activePath: string | null;
  drafts: DraftCommentDto[];
  viewed: Set<string>;
  onSelect: (path: string) => void;
  onToggleViewed: (path: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  added: 'text-emerald-600',
  removed: 'text-rose-600',
  modified: 'text-amber-600',
  renamed: 'text-blue-600',
};

export default function FileTree({
  files,
  activePath,
  drafts,
  viewed,
  onSelect,
  onToggleViewed,
}: FileTreeProps): JSX.Element {
  const groups = useMemo(() => {
    const byDir = new Map<string, PullFileDto[]>();
    for (const f of files) {
      const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '.';
      const list = byDir.get(dir) ?? [];
      list.push(f);
      byDir.set(dir, list);
    }
    return [...byDir.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [files]);

  const draftCount = (path: string): number => drafts.filter((d) => d.filePath === path).length;

  return (
    <nav className="h-full overflow-y-auto p-2 text-sm">
      {groups.map(([dir, dirFiles]) => (
        <div key={dir} className="mb-2">
          <p className="truncate px-1 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400" title={dir}>
            {dir}
          </p>
          {dirFiles.map((f) => {
            const base = f.path.slice(f.path.lastIndexOf('/') + 1);
            const count = draftCount(f.path);
            return (
              <div
                key={f.path}
                className={`group flex items-center gap-1.5 rounded px-1 py-0.5 ${
                  activePath === f.path
                    ? 'bg-blue-100 dark:bg-blue-900/50'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={viewed.has(f.path)}
                  onChange={() => onToggleViewed(f.path)}
                  title="Mark as viewed"
                  className="h-3 w-3 accent-blue-600"
                />
                <button
                  onClick={() => onSelect(f.path)}
                  className={`min-w-0 flex-1 truncate text-left ${viewed.has(f.path) ? 'text-slate-400 line-through decoration-slate-300' : ''}`}
                  title={f.path}
                >
                  <span className={`mr-1 text-[10px] ${STATUS_COLORS[f.status] ?? 'text-slate-400'}`}>●</span>
                  {base}
                </button>
                <span className="text-[10px] text-slate-400">
                  +{f.additions}/−{f.deletions}
                </span>
                {count > 0 && (
                  <span className="rounded-full bg-blue-600 px-1.5 text-[10px] font-semibold text-white">{count}</span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
