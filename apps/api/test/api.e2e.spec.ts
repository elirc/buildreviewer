import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AppError } from '../src/common/errors';
import { AppExceptionFilter } from '../src/common/app-exception.filter';
import { overrideConfigForTests } from '../src/config';
import { PROVIDER_FACTORY } from '../src/modules/github/provider';
import { PrismaService } from '../src/prisma/prisma.service';
import { baseState, FakeProvider, type FakeState } from './fake-provider';

const GOOD_TOKEN = 'ghp_goodtoken1234567890';

const NEW_PATCH = `@@ -1,4 +1,4 @@
 const a = 1;
-const b = 2;
+const b = 21;
 export default a;
 // end`;

describe('ReviewDeck API (integration, fake provider)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let state: FakeState;
  let repoId: string;
  let sessionId: string;
  let c1 = ''; // RIGHT single-line
  let c3 = ''; // LEFT single-line
  let c4 = ''; // will be orphaned by sync

  beforeAll(async () => {
    overrideConfigForTests({
      APP_SECRET: 'integration-test-secret-32-chars',
      DATABASE_URL: 'file:../test-data/test.db',
    });
    state = baseState();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PROVIDER_FACTORY)
      .useValue((token: string) => new FakeProvider(token, state))
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.draftComment.deleteMany();
    await prisma.reviewSession.deleteMany();
    await prisma.repository.deleteMany();
    await prisma.connection.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('connection (#2-#4)', () => {
    it('reports disconnected initially', async () => {
      const res = await http().get('/api/connection').expect(200);
      expect(res.body).toEqual({ connected: false, host: 'github.com' });
    });

    it('rejects a bad token with GITHUB_UNAUTHORIZED', async () => {
      const res = await http().put('/api/connection').send({ token: 'ghp_badtoken12345678' }).expect(401);
      expect(res.body.error.code).toBe('GITHUB_UNAUTHORIZED');
      expect(await prisma.connection.count()).toBe(0);
    });

    it('accepts a valid token and never echoes it back', async () => {
      const res = await http().put('/api/connection').send({ token: GOOD_TOKEN }).expect(200);
      expect(res.body).toMatchObject({ connected: true, login: 'reviewer', name: 'Rev Iewer' });
      expect(JSON.stringify(res.body)).not.toContain(GOOD_TOKEN);
      expect(res.body.tokenHint).toBe('ghp_…7890');
    });

    it('stores the token encrypted, not in plaintext', async () => {
      const conn = await prisma.connection.findFirstOrThrow();
      expect(conn.encryptedToken).not.toContain(GOOD_TOKEN);
      expect(conn.encryptedToken.split(':')).toHaveLength(3);
    });

    it('requires ?confirm=true to disconnect, then reconnects', async () => {
      const res = await http().delete('/api/connection').expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      await http().delete('/api/connection?confirm=true').expect(200);
      expect((await http().get('/api/connection').expect(200)).body.connected).toBe(false);
      await http().put('/api/connection').send({ token: GOOD_TOKEN }).expect(200);
    });
  });

  describe('repos (#5-#7)', () => {
    it('tracks a repo by owner/name', async () => {
      const res = await http().post('/api/repos').send({ owner: 'octo', name: 'demo' }).expect(201);
      expect(res.body).toMatchObject({ owner: 'octo', name: 'demo', defaultBranch: 'main' });
      repoId = res.body.id;
    });

    it('is idempotent when tracking via URL', async () => {
      const res = await http().post('/api/repos').send({ url: 'https://github.com/octo/demo' }).expect(201);
      expect(res.body.id).toBe(repoId);
    });

    it('404s for repos the token cannot see', async () => {
      const res = await http().post('/api/repos').send({ owner: 'octo', name: 'nope' }).expect(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('lists tracked repos with open session counts', async () => {
      const res = await http().get('/api/repos').expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].openSessionCount).toBe(0);
    });
  });

  describe('pulls (#8-#9)', () => {
    it('lists open PRs', async () => {
      const res = await http().get(`/api/repos/${repoId}/pulls`).expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ number: 1, title: 'Add feature' });
      expect(res.body[0].existingSessionId).toBeUndefined();
    });

    it('returns PR detail with file patches', async () => {
      const res = await http().get(`/api/repos/${repoId}/pulls/1`).expect(200);
      expect(res.body.headSha).toBe('head-sha-1');
      expect(res.body.files).toHaveLength(1);
      expect(res.body.files[0].patch).toContain('@@ -1,4 +1,5 @@');
    });
  });

  describe('sessions & draft comments (#10-#12, #15-#17)', () => {
    it('creates a session snapshotting the PR', async () => {
      const res = await http()
        .post('/api/sessions')
        .send({ repositoryId: repoId, prNumber: 1 })
        .expect(201);
      expect(res.body).toMatchObject({ status: 'DRAFT', headSha: 'head-sha-1', prAuthor: 'author-user' });
      sessionId = res.body.id;
    });

    it('is idempotent: returns the existing DRAFT session with X-Existing', async () => {
      const res = await http()
        .post('/api/sessions')
        .send({ repositoryId: repoId, prNumber: 1 })
        .expect(201);
      expect(res.body.id).toBe(sessionId);
      expect(res.headers['x-existing']).toBe('true');
    });

    it('surfaces the session on the PR list', async () => {
      const res = await http().get(`/api/repos/${repoId}/pulls`).expect(200);
      expect(res.body[0].existingSessionId).toBe(sessionId);
    });

    it('creates single-line drafts on both sides', async () => {
      const right = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', line: 2, body: 'Prefer a clearer name', severity: 'ISSUE' })
        .expect(201);
      c1 = right.body.id;
      const left = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'LEFT', line: 2, body: 'Deleting this breaks X', severity: 'BLOCKER' })
        .expect(201);
      c3 = left.body.id;
    });

    it('creates and deletes a multi-line draft', async () => {
      const res = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', startLine: 2, line: 3, body: 'Range note', severity: 'SUGGESTION' })
        .expect(201);
      await http().delete(`/api/comments/${res.body.id}`).expect(200);
    });

    it('rejects anchors outside the diff', async () => {
      const res = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', line: 99, body: 'nope', severity: 'NITPICK' })
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      const inverted = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', startLine: 3, line: 2, body: 'nope', severity: 'NITPICK' })
        .expect(400);
      expect(inverted.body.error.code).toBe('VALIDATION_ERROR');
      const wrongFile = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/missing.ts', side: 'RIGHT', line: 1, body: 'nope', severity: 'NITPICK' })
        .expect(400);
      expect(wrongFile.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('edits a draft body and severity', async () => {
      const res = await http()
        .patch(`/api/comments/${c1}`)
        .send({ severity: 'NITPICK', body: 'Prefer a clearer name (nit)' })
        .expect(200);
      expect(res.body).toMatchObject({ severity: 'NITPICK', body: 'Prefer a clearer name (nit)' });
    });

    it('returns session detail with comments', async () => {
      // extra draft that the upcoming sync will orphan (RIGHT line 5 disappears)
      const res4 = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', line: 5, body: 'Nice touch', severity: 'PRAISE' })
        .expect(201);
      c4 = res4.body.id;
      const res = await http().get(`/api/sessions/${sessionId}`).expect(200);
      expect(res.body.comments).toHaveLength(3);
      expect(res.body.commentCount).toBe(3);
    });

    it('updates summary and verdict while DRAFT', async () => {
      const res = await http()
        .patch(`/api/sessions/${sessionId}`)
        .send({ summaryBody: 'Solid PR overall.', verdict: 'COMMENT' })
        .expect(200);
      expect(res.body.summaryBody).toBe('Solid PR overall.');
    });
  });

  describe('sync & orphaning (#14)', () => {
    it('reports no change when the head is unchanged', async () => {
      const res = await http().post(`/api/sessions/${sessionId}/sync`).expect(201);
      expect(res.body).toEqual({ headShaChanged: false, orphanedCommentIds: [] });
    });

    it('orphans drafts whose anchors vanish after new commits', async () => {
      state.pullMeta['octo/demo#1'].headSha = 'head-sha-2';
      state.pullFiles['octo/demo#1'] = [
        { path: 'src/a.ts', status: 'modified', additions: 1, deletions: 1, patch: NEW_PATCH },
      ];
      const res = await http().post(`/api/sessions/${sessionId}/sync`).expect(201);
      expect(res.body.headShaChanged).toBe(true);
      expect(res.body.orphanedCommentIds).toEqual([c4]);
      const detail = await http().get(`/api/sessions/${sessionId}`).expect(200);
      expect(detail.body.headSha).toBe('head-sha-2');
      const statuses = Object.fromEntries(
        detail.body.comments.map((c: { id: string; status: string }) => [c.id, c.status]),
      );
      expect(statuses[c1]).toBe('DRAFT');
      expect(statuses[c3]).toBe('DRAFT');
      expect(statuses[c4]).toBe('ORPHANED');
    });

    it('re-anchoring an orphaned draft revives it', async () => {
      const res = await http().patch(`/api/comments/${c4}`).send({ line: 4 }).expect(200);
      expect(res.body.status).toBe('DRAFT');
      expect(res.body.line).toBe(4);
    });
  });

  describe('publish (#18)', () => {
    it('blocks publishing when the PR moved (HEAD_SHA_DRIFT)', async () => {
      state.pullMeta['octo/demo#1'].headSha = 'head-sha-3';
      const res = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(409);
      expect(res.body.error.code).toBe('HEAD_SHA_DRIFT');
      const detail = await http().get(`/api/sessions/${sessionId}`).expect(200);
      expect(detail.body.status).toBe('DRAFT');
      state.pullMeta['octo/demo#1'].headSha = 'head-sha-2';
    });

    it('forces COMMENT verdict on your own PR', async () => {
      await prisma.reviewSession.update({ where: { id: sessionId }, data: { prAuthor: 'reviewer', verdict: 'APPROVE' } });
      const res = await http()
        .post(`/api/sessions/${sessionId}/publish`)
        .send({ confirmHeadSha: 'head-sha-2' })
        .expect(400);
      expect(res.body.error.message).toMatch(/own PR/i);
      await prisma.reviewSession.update({
        where: { id: sessionId },
        data: { prAuthor: 'author-user', verdict: 'COMMENT' },
      });
    });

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
      expect(res.body.error.code).toBe('SESSION_NOT_DRAFT');
    });

    it('locks published sessions except for archiving', async () => {
      const patch = await http().patch(`/api/sessions/${sessionId}`).send({ summaryBody: 'edit' }).expect(409);
      expect(patch.body.error.code).toBe('SESSION_NOT_DRAFT');
      const comment = await http()
        .post(`/api/sessions/${sessionId}/comments`)
        .send({ filePath: 'src/a.ts', side: 'RIGHT', line: 2, body: 'late', severity: 'ISSUE' })
        .expect(409);
      expect(comment.body.error.code).toBe('SESSION_NOT_DRAFT');
      const archived = await http().patch(`/api/sessions/${sessionId}`).send({ status: 'ARCHIVED' }).expect(200);
      expect(archived.body.status).toBe('ARCHIVED');
    });

    it('lists sessions filtered by status', async () => {
      const res = await http().get('/api/sessions?status=ARCHIVED').expect(200);
      expect(res.body).toHaveLength(1);
      const empty = await http().get('/api/sessions?status=DRAFT').expect(200);
      expect(empty.body).toHaveLength(0);
    });
  });

  describe('validation & envelope audit', () => {
    it('unknown session → NOT_FOUND envelope', async () => {
      const res = await http().get('/api/sessions/nope').expect(404);
      expect(res.body.error).toMatchObject({ code: 'NOT_FOUND' });
    });

    it('bad status filter → VALIDATION_ERROR', async () => {
      const res = await http().get('/api/sessions?status=BOGUS').expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('health endpoint reports ok', async () => {
      const res = await http().get('/api/health').expect(200);
      expect(res.body).toMatchObject({ status: 'ok', db: 'ok' });
    });
  });
});
