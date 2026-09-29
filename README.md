# ReviewDeck

A web-based code-review workspace for **GitHub pull requests**, inspired by ReviewFlow. Draft review
comments **locally first** — organized into review sessions with severity levels — then publish the
whole session to GitHub **in one batch** as a single PR review.

- **Local-first drafting**: comments live in a local SQLite database while you review. Edit, reorder,
  delete, sleep on it.
- **Severity taxonomy**: `BLOCKER` 🛑 · `ISSUE` ⚠️ · `SUGGESTION` 💡 · `NITPICK` 🔍 · `PRAISE` 🎉 —
  encoded as body prefixes when published, plus a tally in the review summary.
- **One-shot publish**: a session becomes one GitHub review (Comment / Approve / Request changes).
- **Drift-safe**: sessions snapshot the PR `headSha`. New commits are detected; publishing is blocked
  until you sync, and drafts whose anchors vanished are flagged `ORPHANED` (excluded from publish
  until re-anchored).

Single-user, self-hosted, localhost-only (v1). The GitHub token is a Personal Access Token stored
AES-256-GCM-encrypted; it never reaches the browser.

## Quick start

```bash
git clone <this repo> && cd reviewdeck
npm install

cp .env.example .env        # then edit: set APP_SECRET (any string ≥ 16 chars)

npm run db:migrate          # creates data/reviewdeck.db
npm run dev                 # API on http://127.0.0.1:51515, web on http://localhost:5173
```

Open the web app → **Settings** → paste a GitHub token → track a repo from the dashboard → open a PR
→ start reviewing.

> If port 5173 is busy, Vite picks the next free port (the printed URL) — the `/api` proxy follows.

### Required token scopes

- **Classic PAT**: the `repo` scope.
- **Fine-grained token**: *Pull requests: Read & write*, *Contents: Read*, *Metadata: Read* on the
  target repositories.

### Scripts (repo root)

| Script | What it does |
|---|---|
| `npm run dev` | Builds `packages/shared`, then runs API + web dev servers concurrently |
| `npm run build` | Production build of all three workspaces |
| `npm run test` | Shared (vitest) + API (jest/supertest, fake GitHub) + web (vitest/Testing Library) |
| `npm run lint` / `npm run typecheck` | ESLint / tsc across all workspaces |
| `npm run db:migrate` | Applies Prisma migrations (`prisma migrate deploy`) |
| `npm run db:reset` | Drops and recreates the local database |

## Architecture

```
apps/web  (React 18 + Vite + TanStack Query + Tailwind)
   │  /api proxy — the browser never talks to GitHub
apps/api  (NestJS :51515 + Prisma/SQLite + Octokit)
   │  GithubService: token decryption + 60s/300s TTL caches
GitHub REST API
packages/shared  (DTOs, enums, unified-diff parser, severity helpers — single source of truth)
```

- All GitHub traffic goes through the API (`github/` module). Nothing outside that module imports
  Octokit; the `CodeHostProvider` interface keeps a future GitLab provider possible.
- The diff parser in `packages/shared` is used by the web app for rendering **and** by the API for
  comment-anchor validation — same code, no drift.
- Publishing uses modern `line`/`side` anchoring (never the deprecated `position`), and GitHub's
  atomic `POST /pulls/{n}/reviews`: on a 422 nothing is created, the offending drafts are marked
  `FAILED` with a reason, and the session stays `DRAFT`.

## Error envelope

Every API error is `{ "error": { "code", "message", "details?" } }` with codes:
`VALIDATION_ERROR, NOT_FOUND, NO_CONNECTION, GITHUB_UNAUTHORIZED, GITHUB_FORBIDDEN,
GITHUB_RATE_LIMITED, GITHUB_UNPROCESSABLE, SESSION_NOT_DRAFT, HEAD_SHA_DRIFT, INTERNAL`.
Rate limits surface the `x-ratelimit-reset` time so the UI can show "rate limited until HH:MM".

## Testing

- `packages/shared`: diff parser (hunk math, multi-hunk, `\ No newline` markers, single-line hunks),
  anchor validation/orphan detection, severity prefix + tally builders.
- `apps/api`: crypto round-trip + tamper detection; a supertest integration suite against a temp
  SQLite db with a fake `CodeHostProvider` covering connection CRUD (token never appears in any
  response), session idempotency, comment CRUD + anchor rejection, sync-with-drift → orphaning →
  re-anchor revival, publish happy path (prefixes + tally asserted on the outgoing payload),
  HEAD_SHA_DRIFT 409, own-PR verdict rejection, GitHub-422 → `FAILED` drafts, double-publish
  rejection, archive-only lock after publish.
- `apps/web`: Testing Library tests for the comment composer and diff-row anchoring
  (LEFT/RIGHT/line-number mapping, no-patch fallback, composer placement).

## Decisions

Choices made where the spec left room (per §17.3):

1. **SQLite + Prisma enums** — the SQLite connector does not support Prisma `enum`; enum-shaped
   columns are `String`s validated at the app layer against the shared enums (values kept
   UPPER_SNAKE so Postgres can tighten them later).
2. **Orphan detection** uses side+line existence only (the spec's sanctioned fallback): the original
   patch isn't persisted, so row-content matching against "what was originally selected" isn't
   recomputable after the head moves.
3. **PR file cap** — PRs with more than 300 changed files return the full filename list with patches
   stripped and `truncated: true`; the UI shows a "PR too large" banner and disables commenting.
4. **Octokit v19** (`@octokit/rest@19`) — the last CJS line, compatible with the NestJS/CommonJS
   toolchain. Pagination uses route-string form for the two paginated endpoints.
5. **Session-list drift icon** is a client-side hint (localStorage) set by workspaces that detected
   drift — the list endpoint intentionally does not fan out to GitHub for every row.
6. **"Viewed" checkboxes** live in localStorage keyed by session id (UI convenience state, not
   review data), as suggested by §9.2.
7. **Publish retries `FAILED` drafts** automatically on the next attempt (they are publishable
   alongside `DRAFT`; only `ORPHANED` and already-`PUBLISHED` are excluded).
8. **GitHub comment ids** after publish are matched best-effort by path+line from the review's
   comment listing; the review itself succeeding is authoritative.
9. **Shared package consumption** — the API consumes the compiled CJS build; Vite aliases the
   package to its TS source so Rollup sees real ESM named exports.
10. **Re-anchoring** — "Re-anchor" puts the workspace in a pick-a-line mode; the next line-number
    click moves the draft (server re-validates the anchor and revives it to `DRAFT`).

## Future extensions (not built)

Multi-user mode (real auth, Postgres), GitHub App/OAuth, GitLab provider behind `CodeHostProvider`,
thread replies, AI-assisted drafts, webhook-driven freshness, VS Code extension over the same API.

## Source-based improvement course

[Start the course](astraupskill/README.md). It complements the existing project and learning documentation with a focused trace, regression, and practice sequence.
