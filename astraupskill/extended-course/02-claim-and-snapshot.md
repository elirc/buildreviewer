# 2. Conditional claims and the data they protect

The publication method first reads a session, then conditionally updates its status. The first read supports useful early validation, but the conditional update determines who owns the attempt. Two callers can both observe DRAFT before either update executes. A design based only on those observations would admit both callers. The predicate attached to the write is what turns the race into one winner and one loser.

## Work through two callers

Callers A and B both load session R with DRAFT status. Pause them immediately after that read. Release A to run the update where the identifier is R and the status is DRAFT. Its update count is one. Release B next. B uses the same predicate, but the row now has PUBLISHING status. Its count is zero. B reloads the status and reports that the session is not a draft. In this schedule only A proceeds to create a provider review.

This example has an important boundary: it establishes one winner for this local conditional update. It does not establish every property of the complete workflow. If later code bypassed the claim, or if an operator reset the status while A was still running, another publication could become possible. Keep your test assertions aligned with what the test actually controls.

Reverse the release order. The winner changes, but the property does not. A test that only passes when A wins is testing scheduling assumptions, not the business invariant. Prefer asserting one successful claim, one rejected claim, and one permitted provider call. If identifiers or timestamps differ between winners, capture those as evidence without turning one incidental ordering into the contract.

## Why reload after the claim?

The current implementation loads the session again after claiming it. That second read is the basis for selecting publishable comments and building the payload. Notice that this is not the same as having an immutable attempt snapshot. It is a later observation of local state. To decide whether that observation is sufficient, investigate every route that edits comments or the summary and determine whether it rejects edits while the session is PUBLISHING.

This course does not assume all those routes are safe merely because the publication method is careful. Your source exercise is to enumerate writers, identify their status predicates, and record whether each check and write are atomic together. A request could read DRAFT before the publication claim and then write afterward if its own mutation is not protected. That would create a race even though both paths appear to check a status somewhere.

Use a writer matrix with columns for operation, data changed, session-state condition, atomic enforcement point, and test evidence. Include summary editing, verdict changes, comment creation, comment updates, comment deletion, and synchronization. If a path is unavailable or unclear, mark it unverified instead of inventing a guarantee. This matrix becomes the basis for a proposed immutable attempt snapshot.

## Proposed snapshot contract

A future design could record an attempt identifier, confirmed head, payload digest, selected local comment identifiers, and an immutable payload. This is a proposal. It would let reconciliation refer to the exact content that was attempted even if the editable draft later changes. A digest alone is insufficient to explain the review to a human unless the content or a retrievable version is also available.

Decide which fields contribute to the digest. The verdict matters because a comment review and a request-changes review are not interchangeable. Comment anchors matter because the same body on another line is a different review. The confirmed commit matters because a line number is interpreted in a particular diff context. Canonicalization must be explicit; casually serializing an object can make property order or omitted values affect identity in surprising ways.

Do not use a digest as proof that the provider accepted anything. It identifies an intended payload. Remote existence still requires independent provider evidence. Similarly, an attempt identifier is a correlation device until the provider contract gives it stronger meaning. Naming a field `idempotencyKey` does not cause an external system to enforce idempotency.

## Barrier exercise

Design a fake provider with a promise that signals “entered createReview” and another promise that permits it to return. Start A, await the entered signal, then start B while A is paused. Assert that B is rejected and that the fake's invocation count remains one. Release A and verify its final local state. Use a timeout only as a test failure bound, not as the mechanism that creates overlap.

Next pause a draft-edit operation before its write, claim publication in another request, and release the edit. Predict the outcome from the edit route's actual code. If the behavior violates your desired contract, write a characterization test first and a separate proposed fix. Do not change the application merely to make the teaching narrative convenient.

## Assessment

A complete submission contains two schedules, the writer matrix, a minimal barrier design, and an attempt-snapshot proposal with its limits. Reviewers should reject the claim that an initial read “locks” the session unless the implementation explicitly acquires and retains such a lock. They should also reject a fixed-delay concurrency test whose success depends on a fast machine. The goal is to identify the point where permission to publish becomes durable and to prove that competing writers respect it.

[Course index](README.md) · [Answers](answers/01-boundaries.md)
