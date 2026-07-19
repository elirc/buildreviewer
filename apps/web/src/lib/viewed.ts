// "Viewed" per-file checkboxes are UI convenience state, kept in localStorage
// keyed by session id (spec §9.2) — deliberately not review data.
import { useCallback, useState } from 'react';

function storageKey(sessionId: string): string {
  return `reviewdeck-viewed-${sessionId}`;
}

function load(sessionId: string): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey(sessionId));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function useViewedFiles(sessionId: string): {
  viewed: Set<string>;
  toggle: (path: string) => void;
} {
  const [viewed, setViewed] = useState<Set<string>>(() => load(sessionId));
  const toggle = useCallback(
    (path: string) => {
      setViewed((prev) => {
        const next = new Set(prev);
        if (next.has(path)) next.delete(path);
        else next.add(path);
        localStorage.setItem(storageKey(sessionId), JSON.stringify([...next]));
        return next;
      });
    },
    [sessionId],
  );
  return { viewed, toggle };
}

// Drift flags for the sessions list (client-side hint, populated by workspaces
// that detect head movement; see README "Decisions").
const DRIFT_KEY = 'reviewdeck-drifted';

export function markDrifted(sessionId: string, drifted: boolean): void {
  try {
    const set = new Set<string>(JSON.parse(localStorage.getItem(DRIFT_KEY) ?? '[]'));
    if (drifted) set.add(sessionId);
    else set.delete(sessionId);
    localStorage.setItem(DRIFT_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}

export function isDrifted(sessionId: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(DRIFT_KEY) ?? '[]') as string[]).includes(sessionId);
  } catch {
    return false;
  }
}
