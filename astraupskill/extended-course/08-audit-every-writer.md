# 8. The publication claim does not freeze every writer

The initial chapters deliberately asked you to inspect other mutation paths. Now read [CommentsService](../../apps/api/src/modules/comments/comments.service.ts) and [SessionsService](../../apps/api/src/modules/sessions/sessions.service.ts). Their current methods read a session status before later mutations. Several final writes are scoped by identifier alone. This is a concrete code-reading observation, not proof that every possible production schedule has been reproduced.

## A comment creation schedule

CommentsService.create loads a session and rejects it unless it is DRAFT. It then awaits anchor validation, which can fetch diff data, before creating the draft comment. Imagine creation reads DRAFT and pauses during that awaited work. Publication claims the session and reloads its comments. Creation resumes and inserts a new comment afterward. The publication payload may not include that late comment.

The important finding is not that the publication claim is useless. It still excludes another normal publisher. The finding is that a claim only protects cooperating writers. A status check performed before an asynchronous gap does not automatically become a condition on a later insert. The exact externally visible result depends on interleaving, database constraints and other routes; characterize it with a controlled test before proposing a fix.

Design a barrier at the diff-provider boundary in a disposable test harness. Start comment creation and pause after its status read. Start publication and pause after payload selection. Release comment creation, then publication. Inspect the provider payload, the inserted local comment and the final session status. Your assertion should record what happened, including whether a draft comment remains under a published session, rather than forcing the result to match the desired design.

## Patch and delete deserve separate schedules

Comment patch reads the comment and its session, checks DRAFT, optionally validates a new anchor, then updates by comment identifier. A body-only patch and a reanchoring patch have different asynchronous work, but both deserve investigation around publication. A late body change could make the stored comment differ from the text already selected for the provider payload.

Delete similarly checks the session before deleting by comment identifier. If publication selected that comment first, a later deletion could cause local finalization to fail when it tries to update the missing row after remote success. This schedule connects a seemingly local editing race to the ambiguous-outcome policy. The application may correctly retain PUBLISHING after finalization failure, but the avoidable editing race still increases the need for reconciliation.

Write a separate schedule for each operation. Do not infer that one passing create test proves patch and delete are protected. Their database statements and failure consequences differ. Capture the selected payload and local row versions if available so you can explain which content crossed the provider boundary.

## Session edits and synchronization

SessionsService.patch reads status before updating summary, verdict or archive status by identifier. Its special onlyArchiving condition permits an archive-only change even when the session is not DRAFT. The code also permits sync only after a DRAFT check, then performs remote reads and a later local transaction. These observations motivate a broader lifecycle policy: what edits may occur while an attempt is in flight, and what does archive mean for an active publication?

Do not decide that policy by guessing from a button label. An archive may mean hide from a list, prohibit further action, or retain a historical terminal state. If it changes the same status field used by the publication gate, its interaction with finalization must be explicit. A proposed design can separate visibility from publication lifecycle so archiving does not overwrite evidence about an attempt.

## Compare repair strategies

One strategy places editing mutations and status validation in transactions that conflict correctly with publication. Another uses conditional writes tied to a session version or mutation epoch. A third records an immutable publication attempt while allowing the editable draft to continue independently. Each needs a clear ownership contract. Merely adding a transaction wrapper without ensuring the relevant reads and writes interact is not a complete repair.

For inserts, a condition on a parent row is not automatically expressible as the same simple updateMany predicate used for a session claim. Investigate the database and ORM capabilities, and consider a parent version update or a transactional lock strategy where appropriate. Keep the proposed solution concrete enough to test, while avoiding unsupported claims about a database feature not inspected in this exercise.

## Review deliverable

Submit five schedules covering create, patch, delete, summary edit and sync. For each, distinguish a source-level risk from an executed reproduction. Propose one consistent writer protocol and show how every path participates. Include an archive policy and a test that would detect a future writer bypassing the protocol. This exercise teaches system-wide invariant review: a locally correct gate is only one part of a complete concurrency design.

[Index](README.md) · [Review notes](answers/05-writer-and-diff-review.md)
