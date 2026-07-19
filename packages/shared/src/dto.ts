import type { CommentStatus, SessionStatus, Severity, Side, Verdict } from './enums';

export interface ConnectionDto {
  connected: boolean;
  host: string;
  login?: string;
  name?: string | null;
  avatarUrl?: string | null;
  tokenHint?: string;
  tokenScopeNote?: string | null;
}

export interface RepositoryDto {
  id: string;
  owner: string;
  name: string;
  defaultBranch: string;
  isPrivate: boolean;
  addedAt: string;
  openSessionCount: number;
}

export interface RepoInfo {
  owner: string;
  name: string;
  defaultBranch: string;
  isPrivate: boolean;
}

export interface PullSummaryDto {
  number: number;
  title: string;
  author: string;
  authorAvatar: string | null;
  headRef: string;
  baseRef: string;
  updatedAt: string;
  draft: boolean;
  existingSessionId?: string;
}

export interface PullFileDto {
  path: string;
  status: string; // added | removed | modified | renamed | ...
  additions: number;
  deletions: number;
  patch?: string;
  previousPath?: string;
}

export interface PullDetailDto {
  number: number;
  title: string;
  body: string | null;
  author: string;
  authorAvatar: string | null;
  baseRef: string;
  headRef: string;
  baseSha: string;
  headSha: string;
  draft: boolean;
  updatedAt: string;
  files: PullFileDto[];
  truncated: boolean; // true when the PR exceeded the file cap
  totalFiles: number;
}

/** PR metadata without the file list — what the provider's getPull returns. */
export type PullMeta = Omit<PullDetailDto, 'files' | 'truncated' | 'totalFiles'>;

export interface DraftCommentDto {
  id: string;
  sessionId: string;
  filePath: string;
  side: Side;
  startLine: number | null;
  line: number;
  body: string;
  severity: Severity;
  status: CommentStatus;
  failReason: string | null;
  githubCommentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionDto {
  id: string;
  repositoryId: string;
  repoOwner: string;
  repoName: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  baseRef: string;
  headRef: string;
  baseSha: string;
  headSha: string;
  status: SessionStatus;
  summaryBody: string;
  verdict: Verdict;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  githubReviewId: string | null;
  commentCount: number;
}

export interface SessionDetailDto extends SessionDto {
  comments: DraftCommentDto[];
}

/** Payload sent to the code host when publishing a review. */
export interface PublishReviewComment {
  path: string;
  body: string;
  line: number;
  side: Side;
  start_line?: number;
  start_side?: Side;
  /** Local draft id, used to correlate failures; not sent to GitHub. */
  localId: string;
}

export interface PublishPayload {
  commitId: string;
  body: string;
  event: Verdict;
  comments: PublishReviewComment[];
}

export interface SyncResultDto {
  headShaChanged: boolean;
  orphanedCommentIds: string[];
}
