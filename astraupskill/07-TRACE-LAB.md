# Trace success followed by local failure

Begin with one DRAFT session and three publishable comments. Let request A claim PUBLISHING, reload the session, and pass the live-head check. Write down the payload commit and local comment identifiers before the provider call. At this point request B must already be unable to claim the session.

Let the fake provider append one created review and return its identifiers. Immediately fail the local finalization transaction. The provider history still contains that review, while the local database lacks the successful finalization. Follow the catch block with reviewAttempted true and no definite-rejection code. The response becomes PUBLISH_AMBIGUOUS.

Send a second publication request. It sees PUBLISHING and returns SESSION_NOT_DRAFT without adding another provider review. This final assertion connects the error classification to its practical purpose: an uncertain first result must not silently permit a duplicate external effect.

Repeat the trace with a 422 rejection and the release-failure trigger installed. No review is recorded by the fake provider; comment updates begin locally, but release aborts their transaction. Compare the comment rows before and after, then remove the trigger. Explain why retaining the original rejection and conservative claim is more accurate than claiming recovery succeeded. Neither trace proves the behavior of a live provider.

## Source excerpt

From [apps/api/test/api.e2e.spec.ts](../apps/api/test/api.e2e.spec.ts).

```ts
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
        github: { message: 'Unprocessable Entity', errors: [{ message: 'line must be part of the diff in src/a.ts' }] },
      });
      const res = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(422);
      expect(res.body.error.code).toBe('GITHUB_UNPROCESSABLE');
      expect(res.body.error.details.failedCommentIds.length).toBeGreaterThan(0);
      const detail = await http().get(`/api/sessions/${sessionId}`).expect(200);
      expect(detail.body.status).toBe('DRAFT');
      const failed = detail.body.comments.filter((c: { status: string }) => c.status === 'FAILED');
      expect(failed.length).toBeGreaterThan(0);
      expect(failed[0].failReason).toMatch(/line must be part of the diff/);
      state.createReviewError = undefined;
    });

    it('publishes one review with severity prefixes and a tally, retrying FAILED drafts', async () => {
      const res = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
