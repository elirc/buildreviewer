# 6. Reconciliation needs evidence and authority

The current service blocks unsafe repetition and asks for reconciliation. It does not contain the automatic reconciliation system designed in this chapter. Your task is to propose one without weakening the existing publication guard. The central question is whether a particular local attempt corresponds to a particular remote review, not whether any review exists on the pull request.

## Build an evidence bundle

Begin with the local session identifier, repository owner and name, pull-request number, confirmed head, verdict, selected comment identifiers, transformed payload, attempt time window and any returned provider identifier. Some of these facts are available from current records; others motivate the proposed immutable attempt ledger. Mark the source and reliability of every field. A browser screenshot is useful context but weaker association evidence than a provider identifier returned from the exact call.

Remote candidates need their own facts: review identifier, author, commit association if exposed, verdict, bodies, anchors and creation time. Similar text alone is insufficient. Two reviewers may publish the same short comment, or the same reviewer may deliberately publish a follow-up review. A time window narrows candidates but cannot establish identity when clocks differ or several attempts occur close together.

Classify the outcome as confirmed present, confirmed absent under an adequate observation contract, or unresolved. “No candidate found on the first page” is unresolved if the API is paginated. “The token cannot see reviews” is unresolved. “A candidate exists with the same summary but different anchors” requires investigation. Resist collapsing all nonmatches into absence merely to restore the button quickly.

## Pagination and observation freshness

A proposed reconciling adapter must describe how it enumerates candidates. It should record pages examined, continuation completion, observation time, repository identity and permission failures. A cached list can be useful for a screen but insufficient for deciding that a just-attempted review is absent. Freshness requirements belong to the reconciliation contract rather than an incidental cache setting.

Even complete enumeration at one moment may not prove absence if the provider accepts work asynchronously or offers delayed visibility. The correct waiting and retry policy depends on a verified provider contract. This local exercise deliberately leaves that contract as an explicit prerequisite. The learning objective is to recognize the missing premise, not to invent a universal delay that makes absence certain.

## Record a decision without racing another operator

Two operators might investigate the same PUBLISHING row. If one associates it with review G and another decides to release it, an unconditional update could erase the first decision. A proposed reconciliation command should use an attempt identity and an expected reconciliation version or equivalent conditional predicate. The database must reject stale decisions. The audit record and resulting local state should commit together.

For confirmed presence, record the existing remote review rather than publishing again. Map local comments where evidence supports the association and explicitly retain unresolved mappings. For a justified release, record why absence was established and which evidence supports the decision. For unresolved cases, preserve the gate and attach findings. A person viewing the result should understand both what changed and what remains unknown.

## Authority is separate from evidence

Having enough evidence to associate a review does not mean every authenticated user may perform the recovery. Define who may view private review content, who may mark an attempt reconciled, and who may authorize another publication. A command should validate repository or workspace ownership before disclosing evidence. The audit trail should identify the actor and decision, but avoid copying secrets into a general log.

A review workflow can require a second approver for particularly risky releases. That is a product policy proposal, not a universal requirement. Explain the operational cost and when it is justified. In a small single-user tool, a clear explicit confirmation with complete evidence may be more appropriate. The architecture should make the decision traceable without pretending that one policy suits every deployment.

## Independent capstone

Prepare three synthetic incident bundles. In the first, a provider identifier was returned before local finalization failed. In the second, a timeout occurred and two similar reviews are visible. In the third, a complete authorized observation finds none, but the provider's visibility contract is unspecified. Design a reconciliation result for each. At least one must remain unresolved.

Submit a state diagram, an evidence schema, a conditional update contract and a reviewer-facing decision screen. Include a negative test for stale operator decisions and another for incomplete pagination. Your design passes only if it never turns weak evidence into permission to create a duplicate. Performance optimizations can follow after the association rules are explicit.

[Course index](README.md) · [Answers](answers/04-reconciliation.md)
