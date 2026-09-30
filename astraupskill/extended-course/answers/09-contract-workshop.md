# Review notes: creation, DTOs and independent review

Sequential session creation can return an existing DRAFT row, while concurrent lookup misses require separate analysis of database constraints and error recovery. A complete answer defines the uniqueness domain before choosing an implementation. One draft per pull request, one per reviewer and one per head are different product rules. A command key additionally identifies an attempted operation and needs changed-payload behavior.

The DTO exercise should distinguish omission from null, stored dates from serialized strings and compile-time casts from runtime validation. The zero commentCount fallback can hide an omitted count include. A stricter input type or explicit unavailable field is a reasonable proposal if its callers and compatibility are addressed. An unknown status must not default to publication permission.

The independent contract lab should maintain separate browser, application and harness views. Hidden fake-provider acceptance can be known to the harness while the service correctly reports uncertainty. A meaningful rollback assertion rereads all durable rows after a fault inside the transaction. A meaningful concurrency assertion proves the barrier schedule occurred and checks forbidden extra work.

Characterization and proposed behavior must remain separate. An immutable attempt model can pass its own tests without being installed in the application. A learning report should say which layer was executed. Reviewers should reject a report that turns a model pass into a claim that the production service now has the proposed feature.

For maintenance, a source hash change triggers semantic review rather than automatic prose replacement. Keep historical evidence dated. Verify a prose link fix with a link check, a runnable sample with execution and a changed concurrency claim with relevant source and tests. This is proportional verification, not an excuse to omit meaningful checks.

In the paired workshop, full credit requires a concrete trigger, acceptable state set, mutation-sensitive test and operational explanation. The author should be able to say what remains unknown and identify a narrow next observation. The reviewer should challenge the strongest unsupported claim rather than demand a broad rewrite unrelated to the chosen problem.

[Index](../README.md)
