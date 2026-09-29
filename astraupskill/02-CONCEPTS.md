# A failed request does not prove no remote effect

An atomic claim prevents two local callers from owning the same DRAFT session. It does not make the remote request transactional with SQLite. The session therefore needs an honest representation of uncertainty: PUBLISHING remains a retry gate when the application cannot establish whether publication happened.

Before createReview is attempted, a validation or head-check failure has no review-creation effect from this attempt. The service conditionally releases its claim. After the attempt begins, ordinary transport errors are ambiguous. A timeout can occur after the provider accepted the request, and local finalization can fail after a successful provider response. Both cases require reconciliation before another publication.

The adapter's definite rejection codes form a narrower category. Unauthorized, forbidden, and rate-limited responses release the claim. The modeled unprocessable rejection also records comment failure explanations. Its comment updates and release must commit together; otherwise the UI could display partially changed drafts while the claim has an unrelated state.

Conditional release prevents a stale recovery path from overwriting a state it no longer owns. If recovery itself fails, the original provider error remains visible and the claim stays conservative. This is controlled retry behavior, not a claim of exactly-once delivery across the network.

## Source excerpt

From [apps/api/src/modules/publish/publish.service.ts](../apps/api/src/modules/publish/publish.service.ts).

```ts
    } catch (e) {
      if (e instanceof AppError && e.code === 'GITHUB_UNPROCESSABLE') {
        let failedIds: string[] = [];
        try {
          failedIds = await this.markFailedCommentsAndRelease(sessionId, publishable, e);
        } catch {
          // Preserve the provider rejection. The transaction leaves PUBLISHING
          // in place when annotation or release cannot finish safely.
        }
        throw new AppError('GITHUB_UNPROCESSABLE', 'GitHub rejected the review — no review was created', 422, {
          ...e.details,
          failedCommentIds: failedIds,
        });
      }
      const definiteRejection =
        e instanceof AppError &&
        ['GITHUB_UNAUTHORIZED', 'GITHUB_FORBIDDEN', 'GITHUB_RATE_LIMITED'].includes(e.code);
      if (!reviewAttempted || definiteRejection) {
        try {
          await rollback();
        } catch {
          // Preserve the original error and leave PUBLISHING as the retry gate.
        }
        throw e;
      }
      throw new AppError(
        'PUBLISH_AMBIGUOUS',
        'GitHub may have created this review. Reconcile the pull request before retrying.',
        409,
        { sessionId },
      );
    }
  }

  /**
   * GitHub's 422 is atomic — no review was created. Best-effort: match error
   * messages to drafts by file path; if nothing matches, flag every attempted
   * comment so the user can see what was in the failed batch.
   */
  private async markFailedCommentsAndRelease(
    sessionId: string,
    attempted: { id: string; filePath: string }[],
    error: AppError,
  ): Promise<string[]> {
    const github = (error.details as { github?: unknown } | undefined)?.github;
    const raw = JSON.stringify(github ?? error.message);
    let matched = attempted.filter((c) => raw.includes(c.filePath));
    if (matched.length === 0) matched = attempted;
    const reason = summarizeGithub422(github) ?? 'GitHub rejected this comment anchor';
    await this.prisma.$transaction(async (tx) => {
      for (const c of matched) {
        await tx.draftComment.update({
          where: { id: c.id },
          data: { status: 'FAILED', failReason: reason },
        });
      }
      const release = await tx.reviewSession.updateMany({
        where: { id: sessionId, status: 'PUBLISHING' },
        data: { status: 'DRAFT' },
      });
      if (release.count !== 1) throw new Error('Publish claim was lost during 422 recovery');
    });
    return matched.map((c) => c.id);
  }
}

function summarizeGithub422(github: unknown): string | undefined {
  if (!github || typeof github !== 'object') return undefined;
  const g = github as { message?: string; errors?: unknown[] };
  const parts: string[] = [];
  if (g.message) parts.push(g.message);
  for (const err of g.errors ?? []) {
    if (typeof err === 'string') parts.push(err);
    else if (err && typeof err === 'object') {
      const e = err as { message?: string };
      if (e.message) parts.push(e.message);
    }
  }
  return parts.length ? parts.join(' — ') : undefined;
}
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
