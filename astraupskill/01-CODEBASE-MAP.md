# Locate the claim and the external boundary

PublishService receives a session identifier and the head SHA the user confirmed. It loads the local session, checks DRAFT, and attempts an updateMany restricted to that status. The update count decides whether this request owns the publication attempt. After claiming, it reloads the session and comments inside the protected error-handling block.

The GitHub service supplies the live pull-request head and creates the remote review. Local validation rejects empty submissions, head drift, and invalid self-review verdicts before createReview. The payload includes the captured commit, severity-prefixed comments, and a summary tally. reviewAttempted marks the point after which an unclassified failure may mean the provider accepted the request.

Local finalization runs in a Prisma transaction, storing PUBLISHED state and returned provider identifiers. The catch block classifies failures. markFailedCommentsAndRelease handles the modeled 422 rejection by annotating comments and releasing the claim in one transaction.

The integration suite starts the real Nest application and replaces only the provider factory with FakeProvider. Its SQLite database is recreated inside the staged project's test-data directory. Deferred provider promises control concurrency, and a test-owned SQLite trigger injects a recovery failure. These seams target different boundaries and should not be conflated with a fully mocked service.

## Source excerpt

From [apps/api/src/modules/publish/publish.service.ts](../apps/api/src/modules/publish/publish.service.ts).

```ts
    const claim = await this.prisma.reviewSession.updateMany({
      where: { id: sessionId, status: 'DRAFT' },
      data: { status: 'PUBLISHING' },
    });
    if (claim.count === 0) {
      const current = await this.prisma.reviewSession.findUnique({
        where: { id: sessionId },
        select: { status: true },
      });
      throw AppError.sessionNotDraft(current?.status ?? 'missing');
    }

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
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
