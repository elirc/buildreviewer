import { SEVERITIES, type Severity } from './enums';

export const SEVERITY_MARKERS: Record<Severity, string> = {
  BLOCKER: '**[BLOCKER]** 🛑',
  ISSUE: '**[ISSUE]** ⚠️',
  SUGGESTION: '**[SUGGESTION]** 💡',
  NITPICK: '**[NITPICK]** 🔍',
  PRAISE: '**[PRAISE]** 🎉',
};

const PLURALS: Record<Severity, [string, string]> = {
  BLOCKER: ['blocker', 'blockers'],
  ISSUE: ['issue', 'issues'],
  SUGGESTION: ['suggestion', 'suggestions'],
  NITPICK: ['nitpick', 'nitpicks'],
  PRAISE: ['praise', 'praise'],
};

/** Prefix a draft body with its severity marker line, per the publish format. */
export function prefixBody(severity: Severity, body: string): string {
  return `${SEVERITY_MARKERS[severity]}\n\n${body}`;
}

/** "2 blockers · 3 suggestions · 1 praise" — empty string when no comments. */
export function buildTally(severities: Severity[]): string {
  const counts = new Map<Severity, number>();
  for (const s of severities) counts.set(s, (counts.get(s) ?? 0) + 1);
  const parts: string[] = [];
  for (const s of SEVERITIES) {
    const n = counts.get(s);
    if (!n) continue;
    parts.push(`${n} ${PLURALS[s][n === 1 ? 0 : 1]}`);
  }
  return parts.join(' · ');
}

/** Append the severity tally table to a review summary body. */
export function appendTally(summary: string, severities: Severity[]): string {
  const tally = buildTally(severities);
  if (!tally) return summary;
  const suffix = `---\n**Review tally:** ${tally}`;
  return summary.trim().length ? `${summary.trim()}\n\n${suffix}` : suffix;
}
