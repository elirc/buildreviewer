# 1. A review has two places to exist

Read [PublishService](../../apps/api/src/modules/publish/publish.service.ts) before attempting the exercises. This chapter describes the current local implementation. The later attempt-ledger design is an exercise, not an installed feature. The service owns local review sessions, while a code-host provider owns published reviews. Those are separate resources. A successful write to either one does not prove that the other has changed.

## Start with a concrete review

Imagine session R contains a summary and two draft comments, C1 and C2. Its local state is DRAFT. The developer confirms head H. The provider has no corresponding review yet. The request intends to create one provider review and then remember its identifier locally. Write that intention as a pair of states: local DRAFT, remote absent. The desired end is local PUBLISHED with review identifier G, remote review G present. The pair matters more than either state alone.

An HTTP response is a third observation. A browser can receive an error while the provider review exists. It can also fail to receive a successful response after both stores are correct. Treat the browser's outcome as evidence about the communication path, rather than a complete description of durable state. This distinction explains why a user-facing retry button can be dangerous even when its text appears friendly.

The current service claims publication by conditionally changing DRAFT to PUBLISHING. That claim is a local exclusion mechanism. It prevents another normal invocation from passing the same publication gate. It does not make a transaction span the provider. Later, after the provider returns, one local transaction records the session and comment outcomes. The service deliberately leaves PUBLISHING in place when it cannot establish a safe retry.

## Draw the states before the code

Use four columns on paper: local session, local comment records, provider record, caller knowledge. At the initial row, session R is DRAFT, both comments are DRAFT, no provider review exists, and the caller knows only what its loaded page shows. After the conditional update wins, R is PUBLISHING, the comments remain unchanged, the provider remains absent, and the caller is waiting. These facts can coexist without inconsistency: PUBLISHING is an intermediate guard, not a claim that a remote write has completed.

After the provider accepts the review but before the local transaction commits, the provider record exists while local comments still appear as drafts. If the process dies at this moment, the database cannot reconstruct the provider result from a successful local commit because no such commit happened. Releasing the claim automatically would erase the most useful surviving warning that publication might already have occurred.

After local finalization commits, session R is PUBLISHED, its provider review identifier is saved, and the included comments are marked PUBLISHED with available provider comment identifiers. A subsequent read builds the response. Failure of that read does not undo either publication. The catch path must therefore be interpreted with the position of the failure in mind, rather than assuming every caught exception describes the same event.

## Explain the cost of uncertainty

A stuck PUBLISHING row has a real operational cost: the user needs reconciliation. A duplicate remote review has a different cost: external people may receive duplicate comments, notifications, or verdicts. The current implementation chooses to block unsafe repetition when an attempted publication has an uncertain outcome. That choice sacrifices automatic progress in favor of limiting repeat side effects. A useful engineering review names both costs and explains the conditions for resolving the blockage.

Do not describe the choice as universal exactly-once delivery. The local gate only covers code paths that honor it. Manual database edits, another publishing service, changed provider behavior, or a future reconciliation bug could break the intended workflow. A precise claim is narrower: an ambiguous outcome from this invocation leaves a state that the normal publication entry point refuses to publish again.

## Prediction task

Create five rows for these failure positions: before the claim; after the claim but before any provider attempt; during the provider call with no reliable outcome; after provider success but before local commit; after local commit but before the response is delivered. For each row, state whether a remote review may exist, whether automatic re-publication is justified, and which observation would reduce uncertainty. Do not answer only with HTTP status codes.

Then change the initial data so the summary is blank and every comment is already PUBLISHED. Locate the validation that rejects an empty publication. Explain why it occurs after acquiring the claim and why the rollback path can safely release it if the rollback itself succeeds. Now inject a failure in rollback. The original validation error may still be returned, while PUBLISHING survives. Explain how an operator could distinguish a blocked empty attempt from a blocked attempt that might have reached the provider.

## Deliverable and review standard

Submit a one-page state table and a paragraph explaining the difference between business success, durable success, and observed success. A strong answer names the provider boundary, preserves unknown outcomes, and does not infer absence from a timeout. A weak answer says “the transaction handles it” without identifying which transaction owns which writes. Another weak answer treats PUBLISHING as a timer that can always be reset after a fixed interval.

The most valuable follow-up question is: what evidence would let us stop calling this outcome unknown? That leads to the reconciliation chapters. Keep the original prediction table; revise it after the capstone so you can see which assumptions changed.

[Course index](README.md) · [Answers](answers/01-boundaries.md)
