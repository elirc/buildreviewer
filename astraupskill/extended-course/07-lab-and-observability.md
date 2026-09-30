# 7. Run a small model, then explain its limits

The [publication model](labs/publication_model.py) is a dependency-free teaching program. It creates no network requests, reads no credentials and does not open the application's database. Its state is a small Python object. It is useful for predicting failure outcomes and checking the distinction between a local claim and a remote effect. It is not an implementation of Nest, Prisma or the provider adapter.

## Run and inspect

From this directory, run `python labs/publication_model.py`. The built-in checks cover a competing claim, a definite rejection, an ambiguous transport result, local finalization failure after remote acceptance, and an ordinary successful publication. Read the code after making predictions. Each check names the property it asserts so a failed assertion can be traced to a specific misunderstanding.

The model represents a remote write as appending one synthetic record to a list. That makes the external side effect visible even when local finalization raises an exception. The local transaction is represented by delaying all final state changes until after the injected failure point. Real transactions have many more behaviors, but this abstraction is sufficient to ask whether resetting a claim would allow a second remote record.

Do not change the production service for these exercises. Copy the model into a disposable lab directory if you want to introduce a fault. Keep the unmodified reference model available so you can compare outcomes. Your lab submission should show the failing property and the minimal mutation that caused it; a screenshot of a passing program is not enough.

## Three deliberate mutations

First, change the ambiguous path to reset the local state to DRAFT. Run a remote-accepted/local-failed attempt, then retry. Add an assertion that the remote list contains one review. The mutation should make that assertion fail with two records. Explain why a local error response did not authorize another external side effect.

Second, make claim unconditional. Model two callers that both observed DRAFT and then invoke the claim operation. Add a check that at most one owns the claim. This mutation illustrates the difference between reading a condition and atomically enforcing it at mutation time. The model does not simulate a database scheduler; the schedule is explicitly supplied by your calls.

Third, treat every exception as a definite rejection. Create an ambiguous event after the modeled remote write. Observe that the broad exception rule erases uncertainty. Repair the classification by distinguishing the modeled rejection type from the generic ambiguous type. Then explain why the production adapter needs equally precise error categories.

## Turn states into useful observations

Propose structured events for claim acquired, head checked, provider call started, provider result received, local finalization committed, response construction failed and reconciliation decided. Each event should carry a stable session or attempt reference and a phase. Avoid logging full review bodies by default; useful incident diagnosis often needs identifiers and phase transitions more than private text.

Metrics answer different questions. A count of PUBLISH_AMBIGUOUS responses measures outward ambiguous failures, while the age distribution of PUBLISHING rows measures unresolved local work. Those populations may overlap without being identical. A response can be lost entirely, and a row can remain blocked because cleanup failed before a provider attempt. Define the numerator and denominator before naming a metric “publication failure rate.”

An alert on every brief PUBLISHING row would be noisy because PUBLISHING is also the normal in-flight state. An alert based on age needs context: expected provider latency, database availability and an incident runbook. Do not use the alert threshold as an automatic reset threshold. Detection and permission to repeat an external write are separate decisions.

## Incident handoff exercise

Write an operator handoff for a row stuck for fifteen minutes. Include the last known phase, local status, provider-call evidence, available review identifier, recovery attempts and unanswered questions. Exclude guesses presented as facts. End with one safe next observation and one forbidden shortcut, such as blindly resetting the row while the outcome is unresolved.

Have another learner use only the handoff to decide whether they can reconcile the row. If they need information you omitted, add it to the evidence schema rather than adding vague prose. This exercise tests whether observability supports actual decisions. More logs are not automatically better; logs should make the relevant uncertainty smaller.

[Course index](README.md) · [Answers](answers/04-reconciliation.md)
