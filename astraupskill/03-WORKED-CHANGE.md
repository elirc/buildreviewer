# Move ownership into the write predicate

The initial DRAFT read remains useful for a clear error, but it cannot arbitrate concurrent requests. The new updateMany predicate performs that arbitration: only a row still in DRAFT changes to PUBLISHING. A zero count causes the caller to load current state and return SESSION_NOT_DRAFT before reaching the provider.

The winning request reloads data inside try, so even a failed reload enters recovery logic. It validates the live head and submission, builds the payload, marks reviewAttempted, and calls createReview. Success stores the session and all publishable comment results in one local transaction.

Failure handling now separates safe release from ambiguity. A generic error after the external attempt returns PUBLISH_AMBIGUOUS and leaves the existing state protected. A modeled 422 invokes transactional annotation plus conditional release. If that transaction cannot complete, its annotations roll back and the provider rejection is preserved rather than replaced by a secondary database error.

Read the claim, attempted flag, and catch branches as one protocol. Moving the flag after the awaited provider call would misclassify a transport failure. Moving the reload outside try would strand a claim without the intended recovery handling. Replacing updateMany with an unconditional update would reopen the concurrent-publication race.

## Source excerpt

From [apps/api/src/modules/publish/publish.service.ts](../apps/api/src/modules/publish/publish.service.ts).

```ts
    const rollback = async (): Promise<void> => {
      await this.prisma.reviewSession.updateMany({
        where: { id: sessionId, status: 'PUBLISHING' },
        data: { status: 'DRAFT' },
      });
    };
    let reviewAttempted = false;
    let publishable = session.comments.filter(() => false);

    try {
      session = await this.prisma.reviewSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: { repository: true, comments: true },
      });
      const { owner, name } = session.repository;
      publishable = session.comments.filter((c) => c.status === 'DRAFT' || c.status === 'FAILED');

      if (publishable.length === 0 && session.summaryBody.trim() === '') {
        throw AppError.validation('Nothing to publish: no publishable drafts and the summary is empty');
      }
      // Live head check — never publish against a moved PR.
      const pr = await this.github.getPull(owner, name, session.prNumber, true);
      if (pr.headSha !== session.headSha || confirmHeadSha !== pr.headSha) {
        throw new AppError('HEAD_SHA_DRIFT', 'The PR has new commits — sync the session before publishing', 409, {
          sessionHeadSha: session.headSha,
          currentHeadSha: pr.headSha,
        });
      }

      // GitHub rejects APPROVE / REQUEST_CHANGES on your own PR (§7).
      const conn = await this.prisma.connection.findFirst();
      if (conn && conn.githubLogin === session.prAuthor && session.verdict !== 'COMMENT') {
        throw AppError.validation(
          'GitHub does not allow approving or requesting changes on your own PR — switch the verdict to Comment',
        );
      }

      const payload: PublishPayload = {
        commitId: session.headSha,
        event: session.verdict as Verdict,
        body: appendTally(
          session.summaryBody,
          publishable.map((c) => c.severity as Severity),
        ),
        comments: publishable.map(
          (c): PublishReviewComment => ({
            localId: c.id,
            path: c.filePath,
            body: prefixBody(c.severity as Severity, c.body),
            line: c.line,
            side: c.side as Side,
            ...(c.startLine != null ? { start_line: c.startLine, start_side: c.side as Side } : {}),
          }),
        ),
      };

      reviewAttempted = true;
      const result = await this.github.createReview(owner, name, session.prNumber, payload);

      await this.prisma.$transaction(async (tx) => {
        await tx.reviewSession.update({
          where: { id: sessionId },
          data: { status: 'PUBLISHED', publishedAt: new Date(), githubReviewId: result.reviewId },
        });
        for (const c of publishable) {
          await tx.draftComment.update({
            where: { id: c.id },
            data: {
              status: 'PUBLISHED',
              failReason: null,
              githubCommentId: result.commentIds[c.id] ?? null,
            },
          });
        }
      });

      const fresh = await this.prisma.reviewSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: SESSION_INCLUDE,
      });
      return toSessionDto(fresh);
    } catch (e) {
      if (e instanceof AppError && e.code === 'GITHUB_UNPROCESSABLE') {
        let failedIds: string[] = [];
        try {
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
