# 17. Improve latency without moving the safety boundary

Publication includes local reads, a conditional claim, a live provider read, provider review creation, a local transaction and a final read. A performance proposal should identify which phase consumes time before removing checks or combining operations. Faster failure and faster success are different goals, and a cache hit that makes a safety decision stale is not a free optimization.

## Measure phase durations

Instrument synthetic runs with phase start and completion events. Record claim latency, provider-head latency, review-creation latency, local-finalization latency and response-read latency separately. Use a monotonic duration source for elapsed measurements where available, while retaining wall-clock timestamps for correlation. Do not calculate precise elapsed duration by subtracting arbitrary distributed clocks without accounting for their differences.

Build a small table for ten fake-provider runs with varied delays. The exercise can reveal that one slow external phase dominates total latency even when database queries are fast. It can also show that a large number of comments increases local finalization work. Neither observation justifies changing the transaction boundary without evaluating the invariant.

## A loop inside one transaction

The service updates selected comments one at a time inside the transaction. A proposed bulk update could reduce round trips when many comments share the same new status, but individual provider IDs differ. Compare a single bulk status update plus mapping writes with the current loop. Preserve atomicity across the session and all comments, and account for missing mappings.

The correct benchmark uses representative batch sizes and a disposable database. It should measure transaction duration, statements, memory and failure behavior. A microbenchmark that updates an empty comment list says little about a large review. A benchmark that removes the failure injection cases can miss a faster implementation that commits partial state.

## Do not hold local transactions across remote work casually

A tempting redesign opens a database transaction before calling the provider and holds it until finalization. That may appear to make the whole method one unit, but the provider is still outside the database's rollback authority. The long transaction can retain locks or resources while waiting for network I/O without gaining a distributed atomic commit.

Analyze the proposal with a timeline. If the provider accepts and the database commit fails, the same external gap remains. If the provider stalls, other local work may be blocked longer. A local claim followed by short local transactions may be more appropriate, but the choice should be evaluated against the actual storage model and writer protocol. The key lesson is that lexical placement inside a transaction callback does not enroll an HTTP service in the database transaction.

## Bound work and communicate limits

Large reviews can contain many comments, long bodies and large diffs. Define proposed limits based on measured behavior and provider contracts. Validate them before the external side effect where possible so users receive a clear rejection while retry is still safe. Do not invent a provider limit from memory in a course; record it as a parameter to verify against current official documentation when implementing the feature.

For a purely local lab, choose synthetic limits such as a maximum of fifty comments and explain that they are exercise values. Test exactly at, below and above the chosen boundary. A future production limit needs a migration and user-experience plan for drafts already exceeding it. Silently truncating a review would violate the user's confirmed intent.

## Cancellation and time budgets

Define a request time budget separately from the provider outcome. If the browser stops waiting after a timeout, the server may still be running or may already have published. A server-side cancellation token can stop some local work, but after an external request begins, cancellation does not necessarily prove remote absence. The recovery policy must retain uncertainty.

A useful UI can show that the request is taking longer than expected and offer to leave the page while status remains available. It should not label a timed-out request “canceled successfully” unless the system has evidence for that stronger statement. This is a communication requirement derived from the same two-store model, not merely a wording preference.

## Performance review artifact

Submit a phase profile, one optimization proposal, before/after fault expectations and a benchmark plan. Include a rejected optimization that would weaken freshness or atomicity. A strong proposal reduces measured cost while preserving the claim gate, payload identity and finalization semantics. If the dominant latency is external, explain which local improvements remain worthwhile and which are unlikely to affect user experience.

[Index](README.md) · [Review notes](answers/08-migration-and-operations.md)
