# Preserve the uncertainty in the result

**Exercise one.** Request B changes zero rows after A claims the session and returns SESSION_NOT_DRAFT. It never reaches createReview. The database predicate owns the decision; both callers having previously observed DRAFT does not grant both permission to publish.

**Exercise two.** Head drift occurs before reviewAttempted is set, so the claim can return to DRAFT. A generic failure after the external attempt is ambiguous and keeps the retry gate. The error code communicates that the operator must inspect the pull request before trying again.

**Exercise three.** After provider success and local transaction failure, the remote fixture has one review while the local session remains PUBLISHING. Returning DRAFT would incorrectly imply that another call is safe. The service reports PUBLISH_AMBIGUOUS instead of inventing a clean rollback across two systems.

**Exercise four.** Successful 422 recovery marks matching comments FAILED and releases the session atomically. If release fails, the annotations roll back, PUBLISHING remains, and the original GITHUB_UNPROCESSABLE response survives. The trigger regression proves this local transaction property with SQLite.

**Exercise five.** A future reconciliation design needs reliable evidence of whether the remote effect exists and which attempt produced it. Simply retrying after a delay does not supply that evidence. During review, check ownership predicates, flag placement, error classification, and transaction boundaries before evaluating presentation wording or convenience retries.

## Source excerpt

From [apps/api/src/modules/publish/publish.service.ts](../apps/api/src/modules/publish/publish.service.ts).

```ts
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
