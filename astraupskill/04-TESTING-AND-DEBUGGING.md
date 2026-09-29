# Control the provider and fail a real transaction

The concurrent-publication regression holds createReview behind a promise after signaling that the first request arrived. While that request is suspended, the second publication must return SESSION_NOT_DRAFT. Releasing the first promise completes a modeled rejection and checks that the session can return to DRAFT without a created review.

The ambiguous-error regression injects a transport-style failure and checks PUBLISH_AMBIGUOUS, retained PUBLISHING, and rejection of an immediate retry. A separate case lets the fake provider record success, then makes local finalization fail. It verifies that the remote fixture recorded one review while the local claim still blocks another request.

The recovery-rollback regression uses SQLite itself. A temporary trigger rejects the PUBLISHING-to-DRAFT update during 422 handling. The preceding comment annotations must roll back with it. The test compares comment status and failure reason with the original rows, checks the retained claim, and removes the trigger in finally.

These tests model precise boundaries. They do not contact a live pull request. When debugging, inspect both provider fixture history and local database state; either alone can hide the split outcome. Preserve the original error when recovery fails, and keep test cleanup reliable so a failure-injection trigger cannot affect later cases.

## Source excerpt

From [apps/api/test/api.e2e.spec.ts](../apps/api/test/api.e2e.spec.ts).

```ts
    it('atomically claims a session so one concurrent publish reaches the provider', async () => {
      let releaseReview!: () => void;
      let signalStarted!: () => void;
      const started = new Promise<void>((resolve) => {
        signalStarted = resolve;
      });
      state.createReviewGate = new Promise<void>((resolve) => {
        releaseReview = resolve;
      });
      state.onCreateReview = signalStarted;
      state.createReviewError = new AppError(
        'GITHUB_UNPROCESSABLE',
        'GitHub rejected the request',
        422,
      );

      const first = http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .then((response) => response);
      await started;
      const competing = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
      expect(competing.body.error.code).toBe('SESSION_NOT_DRAFT');

      releaseReview();
      expect((await first).status).toBe(422);
      state.createReviewGate = undefined;
      state.onCreateReview = undefined;
      state.createReviewError = undefined;
      expect(state.createdReviews).toHaveLength(0);
      expect((await http().get(`/api/sessions/${sessionId}`).expect(200)).body.status).toBe('DRAFT');
    });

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

```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
