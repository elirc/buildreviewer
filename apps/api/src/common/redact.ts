const TOKEN_PATTERNS = [/ghp_[A-Za-z0-9]{4,}/g, /github_pat_[A-Za-z0-9_]{4,}/g, /gho_[A-Za-z0-9]{4,}/g];

/** Strip anything token-shaped from a string before it reaches a log line. */
export function redact(input: string): string {
  let out = input;
  for (const p of TOKEN_PATTERNS) out = out.replace(p, '***REDACTED***');
  out = out.replace(/(authorization["':\s]+)(?:bearer\s+)?[^\s,"']+/gi, '$1***REDACTED***');
  return out;
}
