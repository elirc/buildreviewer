# 22. Build a contract lab without copying the implementation

This lab asks you to design a new test harness around the provider interface and session store. It is intentionally not a completed application patch. Your deliverable is a small independent model, a fixture corpus and an assertion table that can later be connected to a real adapter. The purpose is to avoid tests that merely repeat the production branches in another file.

## Begin with externally meaningful properties

Choose six properties: one normal claimant may attempt a review; a stale confirmed head cannot reach review creation; an uncertain attempted outcome remains gated; local finalization records session and selected comments together; a known remote success is not repeated merely to recover mappings; and a stale reconciliation decision cannot overwrite a newer one in the proposed design.

Express each property as an observable condition. “Uses updateMany” is an implementation detail. “At most one competing normal request reaches the provider under the controlled claim schedule” is a behavior. “Calls transaction” is weaker than “a failure after an earlier local write leaves all finalization rows unchanged.” Prefer the latter forms when building the oracle.

## Separate the actor views

The browser sees responses and later reads. The application sees provider returns and local database results. The harness can see every synthetic event. Maintain separate views so tests do not accidentally give the application information it would not have. For a lost provider response, the harness can record remote acceptance while the application receives only an error.

This separation makes an important assertion possible: the service should report uncertainty even when the harness knows the remote review exists, because the service has not received that proof. Conversely, when the service has a returned review ID and a local commit succeeds, a later response-loss simulation should not erase the durable success. Model knowledge transitions as well as storage transitions.

## Fixture corpus

Create fixtures for summary-only reviews, one inline comment, a multiline comment, two comments on the same anchor, an orphaned comment, a failed comment and a published comment excluded from a new payload. Include a moved head and an unavailable diff. Each fixture should state why it exists and which property it probes. Avoid a giant default fixture with every feature turned on; small cases are easier to diagnose.

For every fixture, record local IDs, anchors, bodies, severity and expected transformed payload. The expected payload should be independently written or calculated from a small public contract, not obtained by calling the same production transformation function under test. Reusing production helpers can be appropriate in integration setup, but it weakens the independence of a unit oracle if both sides share the same defect.

## Schedules and fault controls

Provide named barriers rather than arbitrary sleeps. A barrier can signal that a session read completed, a claim committed, a payload was selected, a remote record was accepted or a local statement ran. The test chooses when to release each actor. Every wait needs a bounded failure timeout so a broken schedule fails visibly rather than hanging the test suite.

Fault controls should be narrow. “Fail next local commit after first comment update” is better than “database broken” when testing atomicity. “Accept remote record then throw before returning” is better than “provider error” when testing uncertainty. The fixture should retain an event trace so a failing test proves the intended boundary was reached.

## Compare current and proposed behavior

Keep characterization expectations separate from desired-contract expectations. The writer-race chapters identify current read/write gaps worth reproducing. The proposed attempt ledger and stale reconciliation version do not exist in the current application. A harness can model them, but its report must not say the application passed those proposed properties unless an implementation was actually tested.

Use a status column: current source inspected, current behavior reproduced, proposed model checked, application implementation checked. This prevents a teaching artifact from becoming an accidental claim of completed engineering work. It also helps a future developer choose the next implementation task.

## Submission and review

Submit the property list, actor-view model, fixture corpus, barrier API and one complete worked test. Include a mutation that the test detects and an unrelated mutation it does not claim to detect. A strong lab is small enough to understand and precise enough to fail for the right reason. It should be a foundation for implementation, not a performance of testing vocabulary.

[Index](README.md) · [Review notes](answers/09-contract-workshop.md)
