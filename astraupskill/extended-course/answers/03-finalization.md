# Answers: local atomicity

The local transaction encloses the session update and the selected comment updates. It does not enclose the provider's storage. If a later local statement fails, the local rows should return to their pretransaction values while the synthetic provider review remains. The normal publication gate should reject a repeat because the surviving session status is PUBLISHING.

A mock that rejects the transaction before the callback runs tests error handling, not rollback after partial local work. To demonstrate the latter, use a disposable database and an injected failure after an earlier statement has executed. Reread every relevant row outside the failed transaction. The expected result includes unchanged failReason values and provider identifiers, not merely an unchanged session status.

An omitted result.commentIds entry produces a null provider comment ID for that local comment while marking it published. The overall review identifier can still be recorded. This behavior deserves a mapping diagnostic or a reconciliation proposal, but it does not justify creating a second review. A successful remote side effect cannot be undone by redefining a local nullable field as an error afterward.

Failure of the postcommit read can leave both remote and local success intact. A browser recovery flow should therefore read current durable status before proposing another operation. PUBLISHED with a stored review identifier is stronger evidence than an earlier lost HTTP response. PUBLISHING remains a signal to investigate. DRAFT describes current permission under the local state machine, but an attempt history is needed to make stronger claims about earlier remote absence.

Good observability records the phase and stable identifiers without copying tokens or private review bodies into broad logs. A trace that says “publish failed” gives too little information to distinguish a preflight rejection from a finalization failure. The useful unit is the last confirmed boundary, together with the evidence that confirms it.

[Index](../README.md)
