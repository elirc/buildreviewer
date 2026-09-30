# 16. Evolve the schema without inventing historical evidence

Earlier chapters proposed an immutable attempt ledger. This chapter turns that idea into a migration exercise. No schema migration is applied by this course. The challenge is to add future evidence while treating old sessions honestly: existing PUBLISHING rows may not contain enough information to reconstruct the exact payload or provider outcome of an earlier attempt.

## Define a minimal record

A proposed attempt record could contain attempt ID, session ID, created time, actor or connection reference, confirmed head, payload version, payload digest, immutable payload reference, phase and any returned provider review ID. Separate observations from decisions. “Provider call began” is an observation; “safe to retry” is a decision based on evidence and policy.

Do not make every field nullable without documenting which phases require it. A schema that permits impossible combinations is hard to use safely. For example, a recorded provider result should require a review ID under the proposed contract, while a preflight rejection should not require one. You can enforce some relationships in database constraints and others in application validation, but name the enforcement point for each.

## Existing rows need an explicit legacy state

For a historical PUBLISHED session, the stored review ID may be useful evidence, but the exact transformed payload at publication time may be unavailable. For a historical PUBLISHING session, even more is unknown. A migration should not fabricate an attempt timestamp, payload digest or confirmation event from current mutable fields and present it as historical fact.

One strategy creates a legacy-unclassified association record with the known session fields and an explanation of missing evidence. Another leaves old sessions outside the new ledger until an operator investigates them. Compare the operational consequences. The important requirement is that downstream code cannot mistake inferred legacy data for a fully observed new attempt.

## Rollout compatibility

Imagine an old application instance and a new one run simultaneously during deployment. The new instance writes attempt records; the old instance knows only the session status. If both can publish, the new invariant must tolerate or prevent old writes. A schema field alone does not make every instance participate in the protocol.

Design an expand-and-contract rollout: add compatible storage, deploy code that writes and reads the new evidence while honoring old states, verify coverage, then require the new protocol. Describe how to detect an old writer and what rollback means. Do not propose dropping columns or rewriting historical rows merely to simplify the teaching exercise.

## State transitions and append-only evidence

An append-only event log can retain phase observations, while a current attempt row provides efficient status lookup. If you choose both, define how they commit together. Otherwise the row can say finalized while the evidence log lacks the corresponding event, or the log can claim a phase the row never reached. A single local transaction can help for local observations; it still cannot atomically capture a remote effect that occurs outside the database.

For that remote gap, record intent before the call and record the result afterward when available. A crash between those records remains ambiguous. The ledger improves diagnosis and association; it does not remove the fundamental external boundary. A strong migration proposal makes the remaining gap easier to investigate instead of promising it disappears.

## Backfill and verification exercise

Create synthetic historical rows in DRAFT, PUBLISHING, PUBLISHED and ARCHIVED states with varied provider-ID availability. Write a proposed backfill classification for each. Verify counts before and after, preserve original identifiers and retain a mapping of every transformed row. The exercise should be reversible in a disposable database and should not operate on the user's real session store.

Add a compatibility test in which an old-style writer attempts publication during rollout. Decide whether it is rejected, routed through an adapter or temporarily supported under a weaker documented contract. Explain the limitation to operators. Silence is not a compatibility strategy.

## Assessment

Submit the proposed schema, phase invariants, legacy handling table, rollout sequence and rollback plan. The reviewer should find an explicit statement of what cannot be backfilled accurately. Full credit requires avoiding fabricated history and preserving the publication gate during mixed-version operation. Migration quality is measured by maintained meaning, not merely by whether SQL statements execute.

[Index](README.md) · [Review notes](answers/08-migration-and-operations.md)
