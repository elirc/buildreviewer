# Decide when retry is safe

Exercise one: requests A and B read DRAFT, then A performs the conditional claim first. Predict B's update count, response code, and number of provider calls. Explain why a status check before an unconditional update is insufficient.

Exercise two: the live head differs from the confirmed SHA. Predict the session state after rejection and whether createReview was attempted. Contrast that with a connection failure after the request body was sent.

Exercise three: the provider returns a review identifier, but the local transaction fails. Draw the remote and local states separately. Explain why resetting DRAFT would invite duplicate publication even though the caller saw an error.

Exercise four: a modeled 422 identifies invalid comment anchors. Predict comment statuses and session state after successful recovery. Then inject a failure on the release statement after annotations have executed. State what must roll back and which error should reach the caller.

Exercise five: propose a reconciliation workflow for an ambiguous session. List the evidence needed to associate a remote review with the local attempt before allowing another publication. Keep that proposal separate from this change: the current service blocks unsafe retry and reports uncertainty, but does not automatically resolve it.

## Checking your answers

Predict on paper first, then compare against the labelled answers in
[06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md). The authoritative
check is the quoted e2e spec — `apps/api/test/api.e2e.spec.ts` asserts
the exact status codes (409 `PUBLISH_AMBIGUOUS`, then 409
`SESSION_NOT_DRAFT` on retry) and the rollback behaviour, including the
injected SQLite trigger failure. After `npm install`, `npm test` builds
the shared package and runs every workspace suite.

## Source excerpt

From [apps/api/test/api.e2e.spec.ts](../apps/api/test/api.e2e.spec.ts).

```ts
    it('keeps an ambiguous provider outcome in PUBLISHING and blocks retry', async () => {
      state.createReviewError = new Error('connection ended after request write');
      const failed = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
      expect(failed.body.error.code).toBe('PUBLISH_AMBIGUOUS');

      const detail = await http().get(`/api/sessions/${sessionId}`).expect(200);
      expect(detail.body.status).toBe('PUBLISHING');
      const retry = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
      expect(retry.body.error.code).toBe('SESSION_NOT_DRAFT');

      state.createReviewError = undefined;
      await prisma.reviewSession.update({ where: { id: sessionId }, data: { status: 'DRAFT' } });
    });

    it('keeps the claim when local finalization fails after GitHub accepts the review', async () => {
      const reviewsBefore = state.createdReviews.length;
      const reviewIdBefore = state.nextReviewId;
      const transaction = jest
        .spyOn(prisma, '$transaction')
        .mockRejectedValueOnce(new Error('local commit failed after provider success'));
      try {
        const failed = await http()
          .post(`/api/sessions/${sessionId}/publish`)
          .send({ confirmHeadSha: 'head-sha-2' })
          .expect(409);
        expect(failed.body.error.code).toBe('PUBLISH_AMBIGUOUS');
      } finally {
        transaction.mockRestore();
      }

      expect(state.createdReviews).toHaveLength(reviewsBefore + 1);
      expect((await http().get(`/api/sessions/${sessionId}`).expect(200)).body.status).toBe('PUBLISHING');
      const retry = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
      expect(retry.body.error.code).toBe('SESSION_NOT_DRAFT');

      state.createdReviews.length = reviewsBefore;
      state.nextReviewId = reviewIdBefore;
      await prisma.reviewSession.update({ where: { id: sessionId }, data: { status: 'DRAFT' } });
    });

    it('rolls back failed-comment annotations when releasing a rejected publish cannot commit', async () => {
      const before = await prisma.draftComment.findMany({
        where: { sessionId },
        orderBy: { id: 'asc' },
        select: { id: true, status: true, failReason: true },
      });
      await prisma.$executeRawUnsafe(`
        CREATE TRIGGER astra_reject_publish_release
        BEFORE UPDATE OF status ON "ReviewSession"
        WHEN OLD.status = 'PUBLISHING' AND NEW.status = 'DRAFT'
        BEGIN SELECT RAISE(ABORT, 'injected release failure'); END
      `);
      state.createReviewError = new AppError('GITHUB_UNPROCESSABLE', 'Rejected fixture review', 422);
      try {
        const response = await http()
          .post(`/api/sessions/${sessionId}/publish`)
          .send({ confirmHeadSha: 'head-sha-2' })
          .expect(422);
        expect(response.body.error.code).toBe('GITHUB_UNPROCESSABLE');
        expect(response.body.error.details.failedCommentIds).toEqual([]);
        expect((await prisma.reviewSession.findUniqueOrThrow({ where: { id: sessionId } })).status)
          .toBe('PUBLISHING');
        expect(await prisma.draftComment.findMany({
          where: { sessionId },
          orderBy: { id: 'asc' },
          select: { id: true, status: true, failReason: true },
        })).toEqual(before);
      } finally {
        await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS astra_reject_publish_release');
        state.createReviewError = undefined;
        await prisma.reviewSession.update({ where: { id: sessionId }, data: { status: 'DRAFT' } });
      }
    });

    it('marks comments FAILED on a GitHub 422 and keeps the session DRAFT', async () => {
      state.createReviewError = new AppError('GITHUB_UNPROCESSABLE', 'GitHub rejected the request', 422, {
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
