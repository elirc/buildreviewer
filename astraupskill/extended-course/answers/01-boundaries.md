# Answers: state and claim boundaries

Before a claim, this invocation has not called the provider. After the claim but before an attempt, it still has not called the provider; successful rollback can release the claim. During a generic provider failure, remote existence is unknown. After provider success and before local commit, remote existence is known to the running process, but that knowledge may not survive locally. After local commit and before response delivery, both stores may already show success even if the browser sees a network error.

These answers are about this invocation and its controlled initial conditions. If an earlier attempt exists, its remote effects must be considered separately. A claim that no review exists anywhere requires more evidence than proving the current invocation did not call createReview. This distinction prevents a clean local test from being overgeneralized into a complete operational guarantee.

For two competing callers, the conditional DRAFT predicate permits one update count of one and the other of zero. Which caller wins is not part of the invariant. The loser does not reach createReview through the normal path. A read followed by an unconditional write would permit both callers to act on their earlier DRAFT observations. A transaction around unrelated later statements would not repair that admission race.

The writer matrix is intentionally a source investigation rather than a supplied list of guaranteed safe paths. Credit requires concrete mutation sites and atomic predicates. Merely finding an `if` statement is insufficient. A strong answer follows an edit request across its read and write and asks whether a publication claim can interleave between them. If evidence is missing, the honest conclusion is unverified, followed by a proposed controlled schedule.

The snapshot proposal should include commit, verdict, transformed bodies, anchors and selected local identifiers. It should explain canonicalization and retain enough content for human inspection. It should not claim that a digest proves remote acceptance or that an arbitrary local attempt ID is enforced by the provider. Association evidence and remote idempotency are separate contracts.

Score the submission on four dimensions: correct state pairs, atomic claim reasoning, writer investigation and limitations of evidence. Give full credit only when the learner can explain a response error with a successful remote effect. This explanation is more important than memorizing every status code.

[Index](../README.md)
