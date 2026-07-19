import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
} from '@tanstack/react-query';
import type { DraftCommentDto, SessionDetailDto, Severity, Side } from '@reviewdeck/shared';
import { api } from './api';

export const keys = {
  connection: ['connection'] as const,
  repos: ['repos'] as const,
  pulls: (repoId: string) => ['pulls', repoId] as const,
  pull: (repoId: string, number: number) => ['pull', repoId, number] as const,
  sessions: (status?: string) => ['sessions', status ?? 'all'] as const,
  session: (id: string) => ['session', id] as const,
};

export function useConnection() {
  return useQuery({ queryKey: keys.connection, queryFn: api.getConnection });
}

export function useSetConnection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.setConnection,
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteConnection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteConnection,
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useRepos() {
  return useQuery({ queryKey: keys.repos, queryFn: api.listRepos });
}

export function useTrackRepo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.trackRepo,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.repos }),
  });
}

export function useUntrackRepo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.untrackRepo,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.repos }),
  });
}

export function usePulls(repoId: string) {
  return useQuery({ queryKey: keys.pulls(repoId), queryFn: () => api.listPulls(repoId) });
}

export function usePull(repoId: string, number: number, enabled = true) {
  return useQuery({
    queryKey: keys.pull(repoId, number),
    queryFn: () => api.getPull(repoId, number),
    enabled,
  });
}

export function useSessions(status?: string) {
  return useQuery({ queryKey: keys.sessions(status), queryFn: () => api.listSessions(status) });
}

export function useSession(id: string) {
  return useQuery({ queryKey: keys.session(id), queryFn: () => api.getSession(id) });
}

export function useCreateSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ repositoryId, prNumber }: { repositoryId: string; prNumber: number }) =>
      api.createSession(repositoryId, prNumber),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sessions'] });
      void qc.invalidateQueries({ queryKey: ['pulls'] });
    },
  });
}

export function usePatchSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: { summaryBody?: string; verdict?: string; status?: string }) =>
      api.patchSession(id, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.session(id) });
      void qc.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
}

export function useSyncSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.syncSession(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.session(id) });
      void qc.invalidateQueries({ queryKey: ['pull'] });
    },
  });
}

export function usePublishSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (confirmHeadSha: string) => api.publishSession(id, confirmHeadSha),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.session(id) });
      void qc.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
}

/** Optimistically patch the cached session detail's comment list. */
function useOptimisticComments<TVars, TData>(
  sessionId: string,
  mutationFn: (vars: TVars) => Promise<TData>,
  apply: (comments: DraftCommentDto[], vars: TVars) => DraftCommentDto[],
): ReturnType<typeof useMutation<TData, Error, TVars, { previous?: SessionDetailDto }>> {
  const qc = useQueryClient();
  const options: UseMutationOptions<TData, Error, TVars, { previous?: SessionDetailDto }> = {
    mutationFn,
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: keys.session(sessionId) });
      const previous = qc.getQueryData<SessionDetailDto>(keys.session(sessionId));
      if (previous) {
        qc.setQueryData<SessionDetailDto>(keys.session(sessionId), {
          ...previous,
          comments: apply(previous.comments, vars),
        });
      }
      return { previous };
    },
    onError: (_e, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.session(sessionId), ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.session(sessionId) });
    },
  };
  return useMutation(options);
}

export interface CreateCommentVars {
  filePath: string;
  side: Side;
  line: number;
  startLine?: number | null;
  body: string;
  severity: Severity;
}

export function useCreateComment(sessionId: string) {
  return useOptimisticComments<CreateCommentVars, DraftCommentDto>(
    sessionId,
    (vars) => api.createComment(sessionId, vars),
    (comments, vars) => [
      ...comments,
      {
        id: `optimistic-${Date.now()}`,
        sessionId,
        filePath: vars.filePath,
        side: vars.side,
        startLine: vars.startLine ?? null,
        line: vars.line,
        body: vars.body,
        severity: vars.severity,
        status: 'DRAFT',
        failReason: null,
        githubCommentId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  );
}

export type PatchCommentVars = { id: string } & Partial<{
  body: string;
  severity: Severity;
  filePath: string;
  side: Side;
  line: number;
  startLine: number | null;
}>;

export function usePatchComment(sessionId: string) {
  return useOptimisticComments<PatchCommentVars, DraftCommentDto>(
    sessionId,
    ({ id, ...input }) => api.patchComment(id, input),
    (comments, vars) =>
      comments.map((c) => (c.id === vars.id ? { ...c, ...vars, updatedAt: new Date().toISOString() } : c)),
  );
}

export function useDeleteComment(sessionId: string) {
  return useOptimisticComments<string, { ok: true }>(
    sessionId,
    (id) => api.deleteComment(id),
    (comments, id) => comments.filter((c) => c.id !== id),
  );
}
