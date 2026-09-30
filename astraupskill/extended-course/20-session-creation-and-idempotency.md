# 20. Returning an existing draft is not the same as atomic creation

SessionsService.create first looks for an existing DRAFT session for the repository and pull request. If it finds one, it returns that session with existing true. Otherwise it fetches fresh pull metadata and creates a session. The source comment calls this idempotent creation. Review the exact boundary before interpreting that word as a concurrency guarantee.

## Sequential repetition

Under a simple sequential fixture, the first call creates a DRAFT session and the second finds it. The second returns the same identity and does not create another row. This is useful behavior: reopening a pull request can resume an existing draft. The method chooses the most recently created matching draft if several exist, based on its ordering.

Write a test for sequential repetition with a fake provider. Assert the returned session identity and existing flags, and count provider metadata calls. The second call should follow the existing-session branch. Do not reduce the assertion to database row count; returning an unrelated draft with the same pull number from another repository would be wrong even if no new row was created.

## Concurrent misses

Now start two callers and pause both after the existing-session lookup returns no row. Each can then fetch metadata and attempt creation. The inspected method does not itself wrap lookup and creation in one conditional operation. Whether the database rejects a duplicate depends on schema constraints that must be inspected separately. A method-level check is not enough evidence to claim there can never be two drafts.

Design a controlled test in a disposable database. Record both results and query all matching drafts afterward. If a uniqueness constraint rejects one creation, inspect how that error reaches the caller and whether the losing request can return the winner's row. If no constraint prevents the duplicate, record the behavior as a characterization finding and propose the desired invariant.

## Define the uniqueness domain

What should be unique: one DRAFT session per repository and pull request, one active session including PUBLISHING, one session per user, or one session per head? These policies are not equivalent. A new head may deserve a continuation of the same review session or a separate review. Multiple reviewers may legitimately want separate sessions. The schema must encode the chosen product identity rather than an arbitrary convenient key.

Use concrete examples. Two users reviewing the same pull request might need independent drafts. One user opening the same request in two tabs likely expects the same draft. A session already PUBLISHING may need to remain distinct from a newly prepared follow-up review. Decide which of these scenarios the current single-user or connection model supports before adding a uniqueness constraint that blocks legitimate work.

## Lost creation responses

Suppose creation commits but the browser loses the response. Retrying the create operation should ideally recover the existing session under the intended identity contract. If the first session has already changed status, a lookup restricted to DRAFT may not find it. A command identity can make response recovery more precise, but it adds a new contract: how long identities are retained, who owns them and what changed payload means.

Compare natural-key idempotency with explicit command-key idempotency. The natural key derives from business identity, such as reviewer and pull request. The command key identifies one attempted operation. They can coexist but solve different problems. A command key reused for another repository must not silently return the first result. A natural key may intentionally return a current draft even when the repeated request was issued much later.

## Proposed atomic design

One design uses a database uniqueness constraint matching the chosen draft identity and catches a creation conflict to reread the winner. Another stores command receipts in the same transaction as creation. If fresh provider metadata is fetched before the transaction, explain how its head relates to a winner created by another caller. If fetched inside a long transaction, explain the cost and remaining external consistency limits.

Do not claim that a constraint alone provides a pleasant API. The loser still needs a defined response. Nor should a catch-all reread hide unrelated creation failures. Recognize the specific constraint conflict and preserve other errors. Include a test where the repository disappears or metadata fetch fails so the recovery branch cannot misclassify every exception as a duplicate.

## Deliverable

Submit sequential and concurrent schedules, the chosen uniqueness domain, a lost-response case and a proposed error contract. A strong answer explains precisely which meaning of idempotency is supported at each layer. It should be possible to review the proposal without relying on the word idempotent as a substitute for an invariant.

[Index](README.md) · [Review notes](answers/09-contract-workshop.md)
