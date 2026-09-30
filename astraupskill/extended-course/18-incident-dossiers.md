# 18. Investigate three publication incidents

These dossiers are synthetic and independent of the worked examples. Attempt them before opening the review notes. Each contains incomplete observations. Your job is to separate facts from hypotheses, identify the next useful read and avoid actions that could create duplicate remote effects. Do not modify the real application's database to reproduce them; use disposable fixtures.

## Dossier A: the review exists, the session is blocked

At 09:10 a user submits session R. The provider adapter receives review ID G. A database transaction begins, updates the session and one comment, then fails on a later comment update. The HTTP response is an ambiguous-publication error. A fresh database read shows PUBLISHING and the original comment states. A provider inspection shows review G with the expected summary.

Write the causal chain. Explain why the unchanged local comments are consistent with the transaction rollback and why the remote review persists. Identify what evidence is still needed before associating G: repository, pull request, expected head and payload relationship. The supplied summary match is useful but should not be the sole criterion if an exact returned ID is available.

Propose a repair that records the existing review without another createReview call. Decide how to handle one unmapped inline comment. Include an audit entry and a conditional predicate so a concurrent operator cannot overwrite the decision. Your repair plan should state which local rows change and which remote operations are read-only.

## Dossier B: the reviewer changed the body while publishing

At 10:00 comment C contains body B1. A patch request reads DRAFT and pauses during anchor validation. Publication claims the session and constructs a payload containing B1. The patch resumes and stores B2. The provider accepts the review containing B1. Local finalization marks C published without changing its body. A user later sees B2 in the local screen and assumes that text was published.

This dossier is a proposed controlled schedule based on the inspected writer boundaries. First design a reproduction that confirms or refutes it in a disposable test environment. Then distinguish the local stored text from the immutable attempted payload. The incident is not solved merely by changing the published status; the system needs to preserve what actually crossed the external boundary.

Compare two fixes. One prohibits edits through a consistent atomic writer protocol while publication is active. Another creates an immutable attempt snapshot and treats later edits as a new draft revision. Explain the user experience of each. The snapshot design can support continued editing, but it needs clear labels so the user knows which revision was published and which remains unsent.

## Dossier C: a rejection message with no annotations

At 11:30 the provider returns the application's typed unprocessable error. The recovery helper selects two comments for FAILED annotation. The database rejects the later claim-release statement, so the recovery transaction rolls back. The response still reports the provider rejection, but failedCommentIds is empty. The session remains PUBLISHING and neither comment has the new failure reason.

Explain why the empty list does not mean the provider accepted every anchor. It means the local annotation helper did not complete successfully. The original rejection and local recovery failure are separate events. Propose diagnostic fields that let support see both without exposing the full provider error body to every client.

Identify a safe recovery path under the application's definite-rejection assumption, then state what adapter evidence is required to trust that assumption. If an operator cannot associate the rejection with this attempt, the claim should remain unresolved. A status code observed in an unrelated log line is not sufficient to release a specific session.

## Cross-dossier comparison

Build a table with columns for known remote state, local durable state, caller observation, missing evidence and prohibited shortcut. Dossier A has strong evidence of remote presence. Dossier B concerns mismatch between edited local content and attempted content. Dossier C concerns failed local recovery after a modeled definite rejection. All can show PUBLISHING or confusing comment states, but their repairs differ.

Write a support response for each in plain language. Avoid promising that nothing happened when the outcome is unknown. Avoid technical jargon that makes the user responsible for understanding database transactions. Explain what is known, what is being checked and why another publication is temporarily blocked.

## Assessment

The reviewer should look for state evidence, precise association rules, safe local repair and preservation of user intent. Deduct credit for resetting DRAFT solely because the row is old, for re-publishing to obtain missing comment IDs, or for treating the latest mutable body as the historical payload. The strongest submissions include a regression test that would prevent each incident from recurring under the proposed design.

[Index](README.md) · [Review notes](answers/08-migration-and-operations.md)
