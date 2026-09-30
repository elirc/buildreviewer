# 13. The adapter can change what the service knows

Read [OctokitProvider](../../apps/api/src/modules/github/octokit.provider.ts). The publication service does not talk directly to an HTTP socket; it relies on a provider abstraction. That abstraction maps errors, transforms payloads and performs a best-effort follow-up read for comment identifiers. Understanding it is necessary before making claims about definite rejection, remote identity or completeness of returned data.

## Error translation is executable policy

The adapter maps status 401 to GITHUB_UNAUTHORIZED. It maps 403 or 429 to a rate-limit error when the remaining-rate header is zero or the status is 429, otherwise to GITHUB_FORBIDDEN. It maps 404 to NOT_FOUND with a message that acknowledges possible lack of access, and 422 to GITHUB_UNPROCESSABLE with provider data attached. Other errors become INTERNAL with an outward gateway-style status.

These mappings affect publication recovery. The service recognizes a particular subset as definite rejection. A 404 mapped to NOT_FOUND is not in that definite-rejection list. If it occurs after reviewAttempted is true, the publication catch logic can therefore treat it as ambiguous. The correct explanation follows both layers. Looking only at the raw status or only at the service's code list misses the composed behavior.

Build a composition table: raw provider condition, adapter AppError code, service branch, local claim outcome and outward response. Include 401, ordinary 403, 403 with remaining zero, 429, 404, 422 and an untyped transport failure. Mark any external semantic assumptions separately from the local mapping. The table is a code-derived contract, not a certification that every upstream intermediary behaves identically.

## Header parsing can fail too

For rate limiting, the adapter converts a reset header from seconds to an ISO timestamp. Consider malformed, missing or unexpectedly large header values. The local expression may itself throw while trying to construct the mapped error. A robust contract test should characterize those cases using a fake SDK error object. This is a narrow parser exercise, not a reason to change unrelated retry policy.

When reviewing a fix, preserve the original classification even if optional metadata is malformed. The reset time is useful guidance; it should not be allowed to turn a recognized rejection into an unrelated exception accidentally. Label that as a proposed improvement unless implemented. Include a test that omits the header and another that uses a synthetic nonnumeric value, without sending real requests.

## The review succeeds before comment mapping

After the createReview call returns data, the adapter attempts to list comments for that review. It catches errors from that follow-up read and still returns the review identifier with whatever mapping was obtained. This is a deliberate best-effort boundary: failure to discover individual comment IDs does not mean the review creation failed.

Trace a successful review creation followed by a comment-list timeout. The adapter returns a review ID and an empty commentIds map. The service can finalize the session and mark comments published with null individual IDs. This differs from a timeout during the original createReview call, which produces an uncertain publication outcome. The phase where the timeout occurs matters more than the word timeout itself.

Now examine matching. The adapter finds a posted comment with the same path and line for each local comment. It does not include every local anchor field or body in that predicate, and it does not consume a match after using it. Two local comments sharing path and line could therefore map to the same first posted match under an appropriate fixture. Treat this as a source-derived mapping limitation to characterize, not as evidence that a real provider incident has occurred.

## Design a stronger association exercise

Construct two local comments on the same path and line with different bodies or sides. Provide two posted comments in reversed order. Run a disposable adapter test and inspect the resulting map. Then propose a matching policy that uses all reliably returned fields and detects ambiguity instead of guessing. A one-to-one assignment should not reuse the same remote identifier unless the domain explicitly permits that relationship.

A stronger predicate can still fail when provider normalization changes text or when the response omits fields. The proposal should have an unresolved mapping result, not only success and error. It should preserve the successful overall review even when one mapping remains uncertain. This is another example of avoiding a broad retry for a narrow missing piece of evidence.

## Pagination is not uniform across methods

The file-list method uses the SDK pagination helper. The open-pull list method requests one page of up to one hundred items in the inspected code. The review-comment lookup also uses pagination. Do not state that the adapter “handles pagination” as one universal property. Name the method and its behavior.

For a UI list, a one-page limit may be an intentional product boundary or an incomplete feature. For a reconciliation absence claim, incomplete enumeration is more serious. The same technical limit has different implications depending on how the data is used. Write a proposed result contract that reports completeness when a caller needs to reason about absence.

## Adapter test package

Design tests around a fake SDK object rather than live credentials. Cover payload transformation, multiline optional fields, typed error mappings, malformed optional headers, comment-list failure after review success, duplicate-anchor mapping and pagination invocation. The fake should expose calls and supplied arguments so assertions can inspect the boundary exactly.

Keep a separate document for any live-provider contract checks that would require a controlled external environment. Those checks are not executed by this course. The local tests should state that they prove translation and orchestration against the fake contract. A good adapter report narrows uncertainty without pretending a mock is the external service itself.

[Index](README.md) · [Review notes](answers/07-adapter-ui-and-secrets.md)
