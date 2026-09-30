# Review notes: migration, performance and incident portfolios

A legacy migration must preserve missing evidence as missing. Current mutable comments cannot reliably reconstruct a historical attempted payload. A PUBLISHED row's provider ID is useful, while a PUBLISHING row may require investigation. A legacy-unclassified record or deferred reconciliation can be honest approaches; fabricated timestamps and digests presented as observed history are not.

Mixed-version rollout needs a writer protocol. Old instances that ignore attempt records can undermine new invariants. A complete plan explains compatibility, detection, staged enforcement and rollback without erasing the publication gate. An append-only log and current row should commit local observations consistently, while still acknowledging the remote gap between intent and result recording.

Performance work should preserve failure semantics. Holding a local database transaction across an HTTP call does not enroll the provider in rollback and may retain resources longer. A bulk finalization proposal must preserve session/comment atomicity and distinct provider mappings. Benchmarks need representative comment counts and the same fault cases used to establish correctness.

In dossier A, repair local association to the existing review after verifying identity; do not publish again for missing comment IDs. In dossier B, first reproduce the writer schedule, then choose a consistent edit-blocking or immutable-revision policy. In dossier C, the empty failed-ID list reflects failed local recovery, not successful anchors. The provider rejection and recovery failure both belong in diagnostics.

The portfolio should lead with a concrete trigger and observable desired behavior. Technology names are not sufficient designs. A lock proposal needs resource and lifetime; an idempotency proposal needs an enforcing system and changed-payload rule; an outbox proposal needs delivery recovery. The strongest submissions include one characterization test, one desired-contract test and one forbidden-work assertion.

Review absolute claims carefully. “The normal endpoint blocks a PUBLISHING session” is supported by the inspected gate. “Duplicates are impossible” is broader than the evidence. Honest limits make the design easier to operate and maintain. The course is successful when the learner can state those limits and choose the next narrow experiment confidently.

[Index](../README.md)
