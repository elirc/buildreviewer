# Answers: recovery decisions

The incident with an exact provider review identifier is the strongest association candidate. A reconciling read should verify that identifier belongs to the expected repository and pull request before associating it locally. If those checks pass, repair local recording rather than publish again. Preserve any unresolved comment mappings for a narrower follow-up.

The timeout with two similar visible reviews remains unresolved until additional evidence distinguishes them. Matching short text and a rough time window is not enough. The incident with no observed review but an unspecified visibility contract also remains unresolved. Complete pagination removes one source of uncertainty; it does not remove delayed visibility or insufficient authority. A good design exposes that missing premise instead of hiding it behind a timer.

Concurrent operator decisions need a conditional write tied to the same attempt and expected version. If one decision commits first, the stale second decision should fail and refresh its evidence. An unconditional reset could erase a confirmed association and enable a duplicate. Record the decision evidence and resulting status atomically so later readers do not see a state change without its reason.

In the model mutation, resetting DRAFT after remote acceptance permits the next claim and creates another synthetic review. The failed remote-count assertion demonstrates the defect. The reference model's list is deliberately simplistic; it does not simulate real provider behavior, transaction isolation, authentication or transport. Its value is in making the two stores visible and testable with a controlled schedule.

An operator handoff should distinguish last known phase from inferred outcome. “The provider call began” is not equivalent to “the provider accepted.” “Finalization committed” is much stronger. The next safe action should gather evidence or repair a confirmed local association. It should not use row age alone to authorize a new external side effect.

[Index](../README.md)
