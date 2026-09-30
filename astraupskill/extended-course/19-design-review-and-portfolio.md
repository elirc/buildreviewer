# 19. Turn the course into reviewable engineering evidence

The final portfolio should show that you can reason about a real codebase, reproduce a boundary, propose a focused change and communicate its limits. It should not be a collection of copied definitions. Choose one improvement from the course and produce a small design package that another developer could review without having read every chapter.

## Choose a bounded problem

Suitable choices include an immutable publication attempt, an atomic draft-writer protocol, a stronger comment-ID mapping contract, a cache freshness policy for reconciliation or a version-bound recovery command. Avoid combining all of them into one oversized rewrite. A bounded problem makes it possible to state a before-and-after behavior and design meaningful tests.

Start with a trigger. For example, “a comment patch pauses after reading DRAFT while publication selects its payload” is more precise than “fix concurrency.” State the current source evidence and whether the schedule was executed. Then state the desired behavior in observable terms: reject the late edit, preserve it as a new revision, or associate it with another explicit state. The reviewer needs a contract before implementation details.

## Build the design package

Include a state diagram, data changes, operation sequence, failure table, migration considerations and test plan. Every new field should have a purpose. If you add attemptVersion, show which conditional write uses it. If you add payloadDigest, show canonicalization and how content is retained. If you add reconciledAt, show who may set it and what evidence is required.

List alternatives with concrete tradeoffs. “Use a lock” is incomplete without saying which resource, how long it is held, how it interacts with the external call and what happens after a crash. “Use idempotency” is incomplete without naming the enforcing system and changed-payload behavior. “Use an outbox” is incomplete without describing the delivery uncertainty that remains.

## Write tests before broad implementation

Choose one characterization test that demonstrates the current boundary, one failing test for the desired behavior and one negative test that prevents forbidden work. For the writer protocol, the negative test might assert no edit commits after the claim under the chosen policy. For mapping, it might assert ambiguous duplicate anchors do not receive a guessed one-to-one association. For reconciliation, it might reject a stale operator decision.

Keep test fixtures synthetic and local. A fake provider should expose its accepted records so tests can distinguish service knowledge from harness knowledge. A database test should prove the exact atomicity claim using a disposable database. If the test requires a live external contract, separate that prerequisite and do not silently run it with personal credentials.

## Review your own claims

Before presenting the package, underline every sentence containing always, never, atomic, exactly once, secure or guaranteed. For each, name the evidence and scope. Often the right edit is to narrow the sentence: “the normal publish endpoint rejects a PUBLISHING session” is stronger engineering communication than “duplicates are impossible.” Narrow claims are easier to test and less likely to mislead operators.

Do the same for user-facing wording. “The review may have been created; we are checking its status” conveys uncertainty honestly. “Publish failed, try again” can encourage a duplicate. The design package should connect error categories to safe next actions, not treat messages as decoration added after the backend is complete.

## Interview exercise

Ask a partner to challenge the design with five changes: another browser tab edits a comment, the provider accepts but the response is lost, the database fails during finalization, the token is rotated, and an operator makes a stale reconciliation decision. Explain the resulting state without opening the source. Then verify your explanation against the code and revise any unsupported assumption.

The purpose is not to memorize a perfect speech. It is to demonstrate a method: identify identities, draw ownership boundaries, enumerate failure positions, define invariants and choose evidence. A good answer can admit uncertainty and name the next test. A weak answer substitutes a technology name for reasoning about what that technology actually controls.

## Completion rubric

Assess source grounding, correctness, reproducibility, usability and communication on a five-point scale each. Require at least one independently calculated expected result and one meaningful fault injection. The portfolio is complete when the proposal is concrete enough to implement and its limitations are visible enough to review. The application itself remains unchanged by this learning package; implementation is a separate deliberate task.

[Index](README.md) · [Review notes](answers/08-migration-and-operations.md)
