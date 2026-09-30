# 25. Reconstruct a publication from incomplete observations

This workbook gives a final independent exercise in evidence quality. Unlike the earlier dossiers, it intentionally supplies observations out of order and with different reliability. The learner must reconstruct a partial history without inventing events. The exercise uses synthetic identifiers and should be completed on paper or in a disposable text file.

## Observation bundle

Observation O1 is a browser error captured at 14:05 saying the publication outcome is ambiguous. O2 is a current database read at 14:09 showing session R as PUBLISHING with no provider review ID. O3 is a provider-call-start log at 14:04 with session R but no attempt identifier. O4 is a screenshot of a review with a similar summary on pull request 72. O5 is a local comment edit timestamp at 14:03. O6 is a database exception mentioning a missing comment row. O7 is a support note saying the user clicked Publish twice.

First classify each observation by source, identity strength, time precision and what it actually proves. O1 proves what the browser received, not the remote result. O2 proves the state returned by that read, not every earlier state. O4 may show a real review, but a similar summary does not associate it conclusively with R. O7 records a human report that deserves attention but does not reveal whether both clicks reached the server.

## Build a partial order

Use causal relationships where available rather than sorting every event solely by wall-clock time. A database exception may belong to finalization after provider acceptance, but the supplied text alone does not establish that phase. A provider-call-start event precedes its own completion, yet no completion event is supplied. The browser error follows some server processing, but network and clock differences can make exact timestamp comparison misleading.

Draw known edges as solid arrows and hypotheses as dotted arrows. Include at least two plausible histories consistent with the bundle. One may involve remote acceptance followed by local finalization failure. Another may involve a generic provider error and an unrelated review screenshot. The exercise passes only if the learner resists choosing the more convenient history before obtaining association evidence.

## Choose the next three observations

You have time for three read-only checks. Choose them and explain their expected information value. A useful first check might retrieve structured application events with a stable request correlation, if available. Another might inspect the provider review's identifier, repository, author and commit association. A third might inspect the local session and selected comments together, including whether the missing-row exception can be tied to this request.

Do not spend all three checks repeating the same current session read. Repetition can confirm stability, but it may not distinguish the competing histories. Likewise, searching for every error in the system creates noise unless the query is scoped to relevant identity and time. A good investigator chooses observations that would change the recovery decision.

## Define decision thresholds

Write explicit criteria for three outcomes: associate an existing remote review, release a definitely rejected attempt, or keep the attempt unresolved. The first needs a strong match to the attempted command. The second needs evidence that the relevant attempt did not create a review under the trusted adapter contract. The third is appropriate when neither condition is established.

Now suppose the provider returns an exact review ID previously logged as the result of R's call. Update the partial order and recovery plan. Then suppose instead that the provider list is incomplete because the credential cannot access older review pages. Explain why the absence of a match cannot support release. These two new facts should lead to different decisions.

## Write two handoffs

The user handoff should explain the current state, why another publish is blocked and what the system is checking. It should preserve the user's concern about unsent or duplicated comments. Avoid exposing internal exception details that do not help them act. The operator handoff should include the evidence bundle, unresolved hypotheses, next checks and exact proposed conditional repair.

Compare the handoffs for factual consistency. A friendly user message must not claim certainty that the operator notes do not have. An operator message should not assume the user understands why closing a dialog differs from canceling publication. Both should make the safe next step clear.

## Review guide

A strong answer creates at least two plausible histories, separates observations from inferences and chooses checks that distinguish those histories. It never uses a similar summary, a timeout or row age as sole authorization to repeat publication. It recognizes that two clicks can still produce one provider call because the local gate may reject the second.

For the exact-ID update, association becomes much stronger after verifying repository and pull context. Local repair can record the already-created review without another create call. For incomplete provider visibility, uncertainty remains. The correct response is to preserve the gate and seek adequate evidence, not to interpret inaccessible data as absence.

Assess the workbook on evidence classification, causal reasoning, recovery criteria and communication. Give no credit for a confident story unsupported by the bundle, even if it happens to match one plausible scenario. The professional skill is to make decisions whose strength matches the available evidence.

[Index](README.md)
