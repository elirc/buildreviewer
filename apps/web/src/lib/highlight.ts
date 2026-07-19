// Lazy-loaded syntax highlighting via highlight.js (spec §3 — no Monaco).
let hljsPromise: Promise<typeof import('highlight.js')['default']> | null = null;

export function loadHighlighter(): Promise<typeof import('highlight.js')['default']> {
  if (!hljsPromise) hljsPromise = import('highlight.js').then((m) => m.default);
  return hljsPromise;
}

const EXT_TO_LANG: Record<string, string> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  json: 'json',
  css: 'css',
  scss: 'scss',
  html: 'xml',
  xml: 'xml',
  md: 'markdown',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  cs: 'csharp',
  cpp: 'cpp',
  c: 'c',
  h: 'c',
  php: 'php',
  sh: 'bash',
  bash: 'bash',
  yml: 'yaml',
  yaml: 'yaml',
  sql: 'sql',
  kt: 'kotlin',
  swift: 'swift',
  prisma: 'graphql',
};

export function languageForPath(path: string): string | undefined {
  const ext = path.split('.').pop()?.toLowerCase();
  return ext ? EXT_TO_LANG[ext] : undefined;
}
