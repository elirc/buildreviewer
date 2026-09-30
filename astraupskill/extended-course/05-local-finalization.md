# 5. One local transaction after an external side effect

The provider result supplies a review identifier and a map of comment identifiers. The local transaction then marks the session PUBLISHED and updates every selected comment. Its atomicity matters: a partially recorded publication would mislead later screens and reconciliation. Its boundary matters equally: rollback of this transaction does not remove the already-created provider review.

## Enumerate the writes

Start with session R and selected comments C1, C2 and C3. The transaction updates R with status, publishedAt and githubReviewId. It then updates each selected comment's status, clears failReason and stores the available mapped identifier. Draw four local writes inside one box. Draw createReview outside the box and before it. This simple diagram prevents the common mistake of treating the external call as another statement in the database transaction.

If updating C2 fails, the local transaction should not leave R published and C1 updated while C2 and C3 remain old. The local database should roll back the transaction. The provider review remains. The service catches the failure after reviewAttempted became true and reports ambiguity. Local rollback and remote persistence are compatible facts, not contradictory test results.

## Test the boundary you claim

A mocked transaction that throws before any callback runs can prove the service's response to a finalization exception. It does not prove rollback of statements that already ran. A stronger local atomicity test injects a failure after the first local update using a disposable database and then rereads all affected records. The existing API test suite contains related failure cases; inspect their exact fault positions before describing their coverage.

Use a real temporary local database for the rollback property and a fake provider for the external side effect. Record both stores. Assert one provider review exists, the local session remains PUBLISHING, and local comments remain at their pretransaction values. Then invoke publication again and assert that the normal gate rejects it without increasing provider call count. This combines durable local observation with a modeled remote count.

Do not claim that this fake establishes live-provider atomicity or comment identifier mapping behavior. It establishes that the application reacts correctly to the fake's configured contract. An adapter contract test is a separate layer and may require a separately authorized external environment.

## Missing mappings are a design question

The code uses a nullable provider comment identifier when result.commentIds lacks a local ID. Construct a result mapping C1 and C3 but not C2. Predict the committed rows. Then ask what an operator can do with that information. The overall review ID may allow inspection, but a missing individual mapping can make later reconciliation harder.

A proposed schema could store a mapping status or an audit note. Do not turn missing mapping into an automatic repeat of the entire review: the provider has already accepted it. A repair job would need to associate existing remote comments, not create duplicates to fill local identifiers. Explain how identical comment bodies at different anchors complicate association.

## Response construction can also fail

After the transaction, the service reloads the session with repository fields and a comment count, then maps it to a DTO. Suppose that read fails. The session may already be PUBLISHED and the remote review exists. The caller may receive PUBLISH_AMBIGUOUS because the catch path cannot return the expected response. A later successful read can reduce uncertainty more quickly than a provider search in this particular case.

This is a useful observability distinction. Record whether the transaction committed before response construction failed. A plain stack trace may reveal the point, but structured phase information is easier to use reliably. A phase field must avoid including access tokens, full private comment content, or raw provider error bodies unnecessarily.

## Exercise: design a recovery read

Propose a read-only status endpoint or an existing-session refresh flow that helps a browser recover after a lost response. Define responses for DRAFT, PUBLISHING and PUBLISHED. For PUBLISHED, show the recorded review identifier. For PUBLISHING, explain uncertainty without offering an unconditional repeat. For DRAFT, distinguish the current local state from proof that a particular historical request never reached the provider unless attempt evidence exists.

Your proposal should specify polling limits and cancellation behavior. A browser leaving the page should stop local polling without implying that the server's publication was canceled. A second browser tab should observe the same durable status. If you suggest automatic reconciliation, link it to the separate evidence requirements rather than hiding it inside a UI refresh.

## Assessment artifact

Submit a transaction diagram, fault-injection plan, expected before/after rows, and recovery-read contract. The reviewer should be able to point to the exact assertion that would fail if finalization were split across independent writes. They should also find an explicit statement that database rollback cannot undo an external review. Those two properties are the core learning outcome of this chapter.

[Course index](README.md) · [Answers](answers/03-finalization.md)
