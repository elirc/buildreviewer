# 12. Design a failure campaign that teaches causality

A useful failure campaign injects faults at named boundaries and observes both local and remote state. Randomly killing a process can uncover problems, but it often leaves uncertainty about which boundary was exercised. Begin with deterministic fault points, then use broader stress experiments after the expected outcomes are clear.

## Define the experiment envelope

Use synthetic repositories, a fake provider and a disposable local database. The fake should record invocation start, accepted remote record and returned response separately. Those three events let you model “request began,” “remote accepted” and “caller learned the result” without conflating them. The database fixture should start from a known DRAFT session and selected comments.

Name fault points after claim, after live-head fetch, before provider acceptance, after acceptance before response, before local transaction, during a later local statement and after local commit before DTO read. Each point represents a different knowledge state. A single boolean called failPublish cannot express all of them clearly enough for review.

## Use an independent oracle

Write the expected state table before implementing the fake. For each point, list local status, comment fields, remote record count, outward error category and whether normal retry is allowed. The table should come from the business boundary analysis, not from copying whichever branch the code currently executes. When current behavior differs, classify the difference as a characterization finding or a proposed defect based on the intended contract.

An oracle can intentionally leave some values unknown. For a generic timeout, remote count in a real system may be unknown; in a configured fake scenario it is known to the test harness. The outward service response should still reflect the information available to the service, not the hidden knowledge of the test. This is an excellent way to test epistemic boundaries: the harness knows the truth while the application must act conservatively.

## Assert absence of forbidden work

Besides checking returned errors, assert that a losing claimant never calls the provider, a preflight rejection never creates a remote review, and a normal retry of PUBLISHING does not increment remote count. Negative assertions often catch regressions that a success-oriented test misses. They also make the purpose of the gate visible to future maintainers.

For a definite rejection whose annotation transaction fails, inspect every attempted comment's status and failReason. The outward rejection should remain recognizable. A cleanup exception should not replace the primary provider error with a generic database stack trace in the public response, although internal diagnostics should preserve both events.

## Mutation-driven confidence

Introduce one mutation at a time in a disposable copy: remove the claim predicate, release on every exception, split finalization into independent writes, skip the fresh-head flag, or drop the conditional release count check. At least one named test should fail for each mutation. If all tests still pass, either the mutation is equivalent under the fixture or the campaign has a gap.

Do not count mutants as an arbitrary trophy number. Explain which invariant each one threatens and why the failing assertion detects it. A parser mutation and a publication mutation need different oracles. Keep the campaign organized by business boundary so reviewers can find the evidence relevant to a change.

## Operational handoff

After the deterministic campaign, write a short runbook for interpreting an actual incident. It should identify which observations correspond to the modeled boundaries and where real-world evidence may be weaker. A provider timeout in production will not expose the fake's hidden accepted-record list. The runbook must therefore point to reconciliation rather than promise the certainty available in the laboratory.

Submit the fault matrix, fake-provider interface, independent oracle and mutation results. Clearly label proposed tests versus executed ones. A high-quality campaign makes the system easier to reason about; it does not merely increase the number of test files.

[Index](README.md) · [Review notes](answers/06-cache-and-reliability.md)
