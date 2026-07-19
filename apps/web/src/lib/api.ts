import type {
  ApiErrorEnvelope,
  ConnectionDto,
  DraftCommentDto,
  ErrorCode,
  PullDetailDto,
  PullSummaryDto,
  RepositoryDto,
  SessionDetailDto,
  SessionDto,
  Severity,
  Side,
  SyncResultDto,
} from '@reviewdeck/shared';

export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    ...init,
  });
  if (!res.ok) {
    let envelope: ApiErrorEnvelope | undefined;
    try {
      envelope = (await res.json()) as ApiErrorEnvelope;
    } catch {
      // non-JSON error body
    }
    throw new ApiError(
      envelope?.error.code ?? 'INTERNAL',
      envelope?.error.message ?? `Request failed (${res.status})`,
      res.status,
      envelope?.error.details,
    );
  }
  return (await res.json()) as T;
}

export const api = {
  // connection
  getConnection: () => request<ConnectionDto>('/connection'),
  setConnection: (token: string) =>
    request<ConnectionDto>('/connection', { method: 'PUT', body: JSON.stringify({ token }) }),
  deleteConnection: () => request<{ ok: true }>('/connection?confirm=true', { method: 'DELETE' }),

  // repos
  listRepos: () => request<RepositoryDto[]>('/repos'),
  trackRepo: (input: { owner?: string; name?: string; url?: string }) =>
    request<RepositoryDto>('/repos', { method: 'POST', body: JSON.stringify(input) }),
  untrackRepo: (id: string) => request<{ ok: true }>(`/repos/${id}`, { method: 'DELETE' }),

  // pulls
  listPulls: (repoId: string) => request<PullSummaryDto[]>(`/repos/${repoId}/pulls`),
  getPull: (repoId: string, number: number) =>
    request<PullDetailDto>(`/repos/${repoId}/pulls/${number}`),

  // sessions
  createSession: (repositoryId: string, prNumber: number) =>
    request<SessionDto>('/sessions', { method: 'POST', body: JSON.stringify({ repositoryId, prNumber }) }),
  listSessions: (status?: string) =>
    request<SessionDto[]>(`/sessions${status ? `?status=${status}` : ''}`),
  getSession: (id: string) => request<SessionDetailDto>(`/sessions/${id}`),
  patchSession: (id: string, patch: { summaryBody?: string; verdict?: string; status?: string }) =>
    request<SessionDto>(`/sessions/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  syncSession: (id: string) => request<SyncResultDto>(`/sessions/${id}/sync`, { method: 'POST', body: '{}' }),
  publishSession: (id: string, confirmHeadSha: string) =>
    request<SessionDto>(`/sessions/${id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ confirmHeadSha }),
    }),

  // comments
  createComment: (
    sessionId: string,
    input: { filePath: string; side: Side; line: number; startLine?: number | null; body: string; severity: Severity },
  ) =>
    request<DraftCommentDto>(`/sessions/${sessionId}/comments`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  patchComment: (
    id: string,
    input: Partial<{ body: string; severity: Severity; filePath: string; side: Side; line: number; startLine: number | null }>,
  ) => request<DraftCommentDto>(`/comments/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  deleteComment: (id: string) => request<{ ok: true }>(`/comments/${id}`, { method: 'DELETE' }),
};
