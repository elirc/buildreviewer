# 4. Classify failures by what is known

Exception handling in publication is a knowledge problem. An exception name, transport status, and durable outcome are related but different facts. The current implementation keeps a boolean indicating whether the code reached the provider review attempt. It also recognizes particular AppError codes as definite rejections. The resulting policy is narrower and more useful than “retry every error” or “never retry.”

## Before an attempt

Validation, head checks and provider setup can fail before a review is attempted. When reviewAttempted is false, the catch path tries to return the session to DRAFT. If that rollback fails, the code preserves the original error and leaves the claim as a retry gate. This preserves the original diagnostic, but it means the response alone does not tell the caller whether the claim was successfully released.

Consider a head-drift failure followed by a database outage during rollback. The user sees the head-drift error. A later read may show PUBLISHING. The correct support note explains both observations and does not assume the provider received a review merely because the row is blocked. State is evidence to investigate, not a perfect event history.

## During an attempt

Immediately before createReview, the service sets reviewAttempted to true. A generic exception after this point becomes PUBLISH_AMBIGUOUS unless a recognized rejection path applies. The code cannot know from a generic connection failure whether the remote side received the body, accepted the review, or sent a response that was lost. The safest local response is to retain PUBLISHING and require reconciliation.

Build a timeline for a socket closing in three places: before any request bytes leave the client; after bytes arrive but before the provider processes them; after the provider persists the review but before the response reaches the client. A low-level client may expose more evidence for some cases, but the service's generic error path does not encode all those distinctions. A future refinement needs an adapter contract and tests before it can safely classify more errors as definite absence.

## Recognized rejection codes

The current code treats GITHUB_UNAUTHORIZED, GITHUB_FORBIDDEN and GITHUB_RATE_LIMITED as definite rejection categories and tries to release the claim. This course reports the local policy as implemented. It does not certify all future provider responses, proxies or adapter mappings. To strengthen confidence, examine the adapter that constructs AppError values and verify that its mappings preserve the assumptions the service makes.

An ordinary Error whose message contains the word “forbidden” is not equivalent to an AppError with the recognized code. Tests should include that difference. Overly broad string matching can accidentally convert an uncertain outcome into a safe-to-retry signal. Likewise, catching every HTTP 4xx as definite absence would silently expand the contract beyond the current explicit list.

## The special 422 path

GITHUB_UNPROCESSABLE follows a separate recovery transaction. The helper matches provider error text to attempted comment paths, falls back to all attempted comments if no path matches, marks the selected comments FAILED, and releases the session. If annotation or release cannot commit, the transaction leaves the prior local state intact. The outward response preserves the provider rejection and reports an empty failed-ID list when the recovery did not complete.

This path relies on the application's interpretation that this provider rejection created no review. Treat that as a boundary contract to test with the provider adapter, rather than a mathematical property of the number 422. The local transactional property is easier to establish: annotation and release must succeed together or roll back together.

## Diagnostic exercise

Classify six events: empty payload; stale confirmed head; typed unauthorized error; untyped network exception; successful provider result followed by a local transaction exception; typed unprocessable error followed by a release failure. For each, record the branch, expected session status if recovery succeeds, expected status if recovery fails, remote existence knowledge, and next safe user action.

Avoid a table in which every row ends with “retry.” For an ambiguous remote result, the next action is evidence collection and reconciliation. For a definite rejection with a stuck local claim, the next action may be repairing local recovery after proving the rejection belongs to this attempt. For stale confirmation, the user must review updated content before submitting a new confirmed head.

## Review criteria

A good classification makes uncertainty explicit and distinguishes current local policy from a verified external contract. It also preserves the original error when cleanup fails, while proposing additional observability for the cleanup failure. A poor classification treats a timeout as proof that nothing happened, treats all exceptions as equivalent, or changes status to DRAFT merely because PUBLISHING has lasted longer than expected.

[Course index](README.md) · [Answers](answers/02-failure-classification.md)
