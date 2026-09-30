# ReviewDeck publication engineering

Continue from the [original starter course](../README.md). Read the source-linked lessons, make predictions before opening answers, run the isolated teaching lab, and complete an independent capstone. Proposed changes are explicitly labeled; application code is unchanged. Historical verification claims are not current execution evidence.

## Learning route

- [1. A review has two places to exist](01-publication-state.md)
- [2. Conditional claims and the data they protect](02-claim-and-snapshot.md)
- [3. Head confirmation is part of the command](03-head-and-payload.md)
- [4. Classify failures by what is known](04-rejections-and-ambiguity.md)
- [5. One local transaction after an external side effect](05-local-finalization.md)
- [6. Reconciliation needs evidence and authority](06-reconciliation-design.md)
- [7. Run a small model, then explain its limits](07-lab-and-observability.md)
- [8. The publication claim does not freeze every writer](08-audit-every-writer.md)
- [9. A comment anchor belongs to a side of a diff](09-diff-coordinates.md)
- [10. An anchor can be syntactically valid and semantically wrong](10-reanchoring-and-sync.md)
- [11. Cache keys are claims about identity](11-cache-and-identity-lifetimes.md)
- [12. Design a failure campaign that teaches causality](12-fault-campaign-design.md)
- [13. The adapter can change what the service knows](13-provider-adapter-contract.md)
- [14. Diagnose publication without exposing credentials](14-secrets-and-diagnostic-boundaries.md)
- [15. The publish dialog communicates permission and uncertainty](15-publish-dialog-as-a-state-machine.md)
- [16. Evolve the schema without inventing historical evidence](16-attempt-ledger-migration.md)
- [17. Improve latency without moving the safety boundary](17-performance-without-weaker-guarantees.md)
- [18. Investigate three publication incidents](18-incident-dossiers.md)
- [19. Turn the course into reviewable engineering evidence](19-design-review-and-portfolio.md)
- [20. Returning an existing draft is not the same as atomic creation](20-session-creation-and-idempotency.md)
- [21. A DTO is a promise about what callers can know](21-dto-and-nullability-contracts.md)
- [22. Build a contract lab without copying the implementation](22-independent-contract-lab.md)
- [23. Keep the learning contract useful as the code changes](23-maintenance-and-regression-triage.md)
- [24. Practice a complete paired engineering review](24-paired-review-session.md)
- [25. Reconstruct a publication from incomplete observations](25-forensic-evidence-workbook.md)
- [26. Transfer the publication lesson to a new boundary](26-learning-transfer-check.md)

## Separate review material

- [Answers: state and claim boundaries](answers/01-boundaries.md)
- [Answers: payload and failure classification](answers/02-failure-classification.md)
- [Answers: local atomicity](answers/03-finalization.md)
- [Answers: recovery decisions](answers/04-reconciliation.md)
- [Review notes: writers, coordinates and synchronization](answers/05-writer-and-diff-review.md)
- [Review notes: cache and fault campaigns](answers/06-cache-and-reliability.md)
- [Review notes: adapter, credentials and dialog](answers/07-adapter-ui-and-secrets.md)
- [Review notes: migration, performance and incident portfolios](answers/08-migration-and-operations.md)
- [Review notes: creation, DTOs and independent review](answers/09-contract-workshop.md)

The Python lab in `labs` uses synthetic state and no network or application database. Its guide describes the model limitations. Current execution and preservation evidence is recorded in the workspace nine-project expansion report.
