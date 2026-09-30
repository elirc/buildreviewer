# Publish one review and preserve uncertain outcomes

ReviewDeck collects a local review session and publishes one batch to a code-host provider. The local database and the provider cannot share one transaction. A request can therefore create a remote review and fail before the local application records success. Blindly returning the session to DRAFT would make a duplicate publication possible.

This improvement claims DRAFT sessions atomically before provider work. Competing publishers cannot both pass a preliminary read and submit the same session. Definite pre-publication failures can release the claim; uncertain outcomes remain protected and return PUBLISH_AMBIGUOUS with reconciliation guidance. A successful result records the session and comment identifiers together locally.

The course follows that distinction through the service, the fake-provider integration tests, and the failure exercises. Read the map and concepts before tracing the worked change. Practice asks which outcomes are safe to retry, and the separate solutions explain the retained state. Verification records executed commands rather than assuming that source inspection proves runtime behavior.

The tests use a local SQLite database and a fake provider. They can prove the application's response to modeled failures, not GitHub's live behavior or exactly-once remote delivery. Human reconciliation remains necessary when the remote outcome is uncertain; no automatic reconciliation service is added here.

## Source excerpt

From [apps/api/src/modules/publish/publish.service.ts](../apps/api/src/modules/publish/publish.service.ts).

```ts
  async publish(sessionId: string, confirmHeadSha: string): Promise<SessionDto> {
    let session = await this.prisma.reviewSession.findUnique({
      where: { id: sessionId },
      include: { repository: true, comments: true },
    });
    if (!session) throw AppError.notFound('Session not found');
    if (session.status !== 'DRAFT') throw AppError.sessionNotDraft(session.status);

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
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)


## Extended learning route

[Open the deeper lessons, isolated labs, answers and capstone](extended-course/README.md).
