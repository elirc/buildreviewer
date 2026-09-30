# 24. Practice a complete paired engineering review

This final workshop combines code reading, prediction, testing and explanation in one bounded session. Two learners alternate as author and reviewer. The author prepares a proposed change; the reviewer challenges its assumptions with concrete schedules. Neither role should rely on memorized slogans about transactions or retries.

## Preparation

Choose one of three proposals: make draft editing cooperate atomically with publication, improve remote comment association, or add versioned reconciliation decisions. Prepare a one-page problem statement using a trigger from the earlier chapters. Include the current source locations, the desired outcome and the smallest data or API change that might achieve it.

The reviewer prepares four questions before seeing the implementation sketch. Ask what identity the operation uses, which system owns each write, where failure can leave uncertainty and how the test proves the dangerous schedule occurred. These questions apply to all three proposals but should receive project-specific answers. An answer that could describe any web application is too vague.

## Round one: state prediction

The author draws a successful sequence and one failed sequence. The reviewer adds a second browser tab or a second operator at the most vulnerable point. Together they list acceptable final states before discussing code. This prevents implementation convenience from silently defining the contract.

For the editing proposal, decide whether a late edit is rejected or retained as a new revision. For mapping, decide how unresolved associations appear without repeating the review. For reconciliation, decide which stale decision loses and how the actor learns to refresh. Each decision should be visible to the user or operator in a way that preserves intent and evidence.

## Round two: test challenge

The author presents one test. The reviewer proposes a mutation that should make it fail. If the test still passes under the mutation, identify whether the mutation is irrelevant or the test is weak. Add a negative assertion where useful: no extra provider call, no stale overwrite, no guessed mapping or no partial local finalization.

Then challenge the test's environment. Does it use a fake transaction that cannot prove rollback? Does it depend on a sleep? Does it reuse the implementation to calculate expected output? Does it reach the intended boundary, or does an earlier validation reject the fixture? The goal is to strengthen causal evidence, not merely add more assertions.

## Round three: operational explanation

The reviewer plays a user who received an error after pressing Publish. The author explains what is known and what happens next in plain language. They must not promise that nothing was created if the result is uncertain. They must also avoid overwhelming the user with internal details that do not help a decision.

Next the reviewer plays an operator. The author identifies the last confirmed phase, evidence sources, authority required for recovery and the conditional write that prevents a stale repair. The same system needs different explanations for users and operators, but both must agree on the underlying facts.

## Retrospective

Write three observations: an assumption that survived scrutiny, an assumption that changed and a remaining uncertainty. For the uncertainty, propose one narrow experiment or source inspection. Do not end with a generic request for more testing. Name the exact boundary and expected evidence.

The workshop passes when both learners can explain the design's behavior under a lost response and a concurrent actor. Keep the final artifact in a portfolio with the source-inspection date and test scope. That artifact is more useful than a claim of mastery based on reading volume alone.

[Index](README.md) · [Review notes](answers/09-contract-workshop.md)
