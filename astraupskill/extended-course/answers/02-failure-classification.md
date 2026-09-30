# Answers: payload and failure classification

A nonempty summary with no publishable comments passes the empty-publication guard. A whitespace-only summary with a FAILED comment also passes because that comment is selected. Whitespace-only summary with only PUBLISHED comments fails because no selected comments remain. The relevant condition combines both emptiness observations. It does not require an inline comment for every review.

The stale-head cases reject before createReview. A successful cleanup returns the local session to DRAFT; a failed cleanup can retain PUBLISHING while preserving the head-drift error. A typed recognized authorization or rate-limit rejection follows the definite-rejection release path. An ordinary Error with a similar message does not qualify for that branch. The type and code checks are part of the policy.

A generic network exception after reviewAttempted is set yields ambiguity and retains the gate. Provider success followed by local commit failure does the same, despite stronger in-process knowledge that the remote review exists. The response does not contain a complete durable event ledger. A proposed ledger could preserve more evidence, but it must be implemented and tested before operators rely on it.

For the unprocessable path, successful recovery marks matched attempted comments FAILED and releases DRAFT in one local transaction. If no paths match the error text, the helper selects all attempted comments. Failure during annotation or release rolls back those local changes. The outward typed rejection remains, and the failed-ID list is empty when the helper does not return successfully. This is not permission to assume annotations committed because the caller saw a 422.

For payload anchors, startLine controls inclusion of start_line and start_side. A null startLine omits those optional properties in the mapped object. The same local comment body can be transformed with a severity prefix, and summary construction includes a tally. Tests should compare the transformed payload, not merely the raw form fields.

Award credit for explicitly separating a service policy from a live-provider guarantee. An answer that says “all 422 responses everywhere are atomic” overstates the local evidence. The course establishes how this application interprets its typed adapter error and what its local recovery transaction does with that interpretation.

[Index](../README.md)
