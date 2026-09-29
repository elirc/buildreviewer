# Read local and simulated evidence separately

The recorded commands appended below are the acceptance evidence. Dependency installation, a generated Prisma client, or a source review alone does not establish passing tests. Failed attempts remain in the campaign history, and each accepted command must finish with exit zero before delivery.

The API integration suite runs the real Nest endpoints and a local SQLite database with FakeProvider replacing the code-host boundary. Its concurrency gate controls when createReview returns. Its transport and finalization failures model uncertain outcomes. The recovery trigger tests actual SQLite rollback of comment annotations and claim release.

Earlier Jest attempts stopped during SQLite schema setup. Direct CLI and standalone setup diagnostics succeeded; the subsequent API command includes RUST_LOG=info and records successful fixture creation. The precise cause of the earlier engine error was not established. The setup helper now invokes the installed Prisma CLI through Node, avoids shell-based npx resolution, and reports process-launch errors. A later regression run found that the simulated successful publication advanced the shared fake review-ID counter; its cleanup now restores that counter along with the fake review list before the existing publication assertions run.

Frontend and shared-package checks cover their own transformations and types. They must not be summarized as live GitHub publication or production validation. No external review was sent as part of this improvement, and no credentials or user repositories are needed for the modeled provider behavior.

Known limits include manual reconciliation for ambiguous sessions and dependence on the adapter's classification of definite rejection. A process crash can also leave a PUBLISHING session requiring investigation. This change deliberately retains that uncertainty instead of treating every failure as retryable. Original snapshots, source links, exercises, and separate solutions accompany the implementation so a reviewer can trace each claim to code and evidence. Human learning remains unassessed by these software checks.

## Source excerpt

From [apps/api/test/api.e2e.spec.ts](../apps/api/test/api.e2e.spec.ts).

```ts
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
        .expect(201);
      expect(res.body.status).toBe('PUBLISHED');
      expect(res.body.githubReviewId).toBe('900');
      expect(res.body.publishedAt).toBeTruthy();

      expect(state.createdReviews).toHaveLength(1);
      const { payload } = state.createdReviews[0];
      expect(payload.event).toBe('COMMENT');
      expect(payload.commitId).toBe('head-sha-2');
      expect(payload.body).toContain('Solid PR overall.');
      expect(payload.body).toContain('1 blocker · 1 nitpick · 1 praise');
      expect(payload.comments).toHaveLength(3);
      const blocker = payload.comments.find((c) => c.body.startsWith('**[BLOCKER]** 🛑'));
      expect(blocker).toBeDefined();
      expect(blocker?.side).toBe('LEFT');
      expect(blocker?.body).toContain('\n\nDeleting this breaks X');

      const detail = await http().get(`/api/sessions/${sessionId}`).expect(200);
      for (const c of detail.body.comments) {
        expect(c.status).toBe('PUBLISHED');
        expect(c.githubCommentId).toBeTruthy();
      }
    });

    it('rejects a double publish', async () => {
      const res = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)

## Recorded command evidence

The accepted test evidence covers **72 distinct passing tests**. The commands below define the verified scope; repeated targeted runs do not increase the count.

| Check | Recorded command | Exit | Evidence |
|---|---|---:|---|
| `astra-buildreviewer-shared-tests-r1` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "test", "-w", "@reviewdeck/shared", "--", "--maxWorkers=1", "--minWorkers=1", "--testTimeout=30000"]` | 0 | [record](evidence/astra-buildreviewer-shared-tests-r1.json), [log](evidence/astra-buildreviewer-shared-tests-r1.log) |
| `astra-buildreviewer-api-tests-r4` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "test", "-w", "@reviewdeck/api", "--", "--testTimeout=60000"]` | 0 | [record](evidence/astra-buildreviewer-api-tests-r4.json), [log](evidence/astra-buildreviewer-api-tests-r4.log) |
| `astra-buildreviewer-web-tests-r1` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "test", "-w", "@reviewdeck/web", "--", "--maxWorkers=1", "--minWorkers=1", "--testTimeout=60000", "--hookTimeout=60000"]` | 0 | [record](evidence/astra-buildreviewer-web-tests-r1.json), [log](evidence/astra-buildreviewer-web-tests-r1.log) |
| `astra-buildreviewer-typecheck-r1` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "typecheck"]` | 0 | [record](evidence/astra-buildreviewer-typecheck-r1.json), [log](evidence/astra-buildreviewer-typecheck-r1.log) |
| `astra-buildreviewer-build-r1` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "build"]` | 0 | [record](evidence/astra-buildreviewer-build-r1.json), [log](evidence/astra-buildreviewer-build-r1.log) |
