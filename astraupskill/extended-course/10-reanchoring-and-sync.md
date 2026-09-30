# 10. An anchor can be syntactically valid and semantically wrong

When a pull request changes, an old line number can disappear or point to different code. SessionsService.sync fetches the current pull metadata and, when the head changes, loads the new diff and revalidates selected local comment anchors. This is useful structural validation. It is not a semantic proof that the comment still discusses the intended code.

## Follow the status changes

The sync method considers DRAFT, FAILED and ORPHANED comments. If the current anchor no longer validates, it marks the comment ORPHANED unless it already has that status. If an ORPHANED comment's anchor validates again, it returns the comment to DRAFT. A FAILED comment whose anchor is valid does not automatically follow that same revival branch in the inspected sync code.

Compare this with explicit comment reanchoring. CommentsService.patch detects whether anchor fields were supplied, validates the resulting anchor and revives ORPHANED or FAILED comments to DRAFT while clearing failReason. A body-only edit does not count as reanchoring. Those differences deserve a small transition table because a user may reasonably expect editing the text to repair a failure when the code requires an anchor change.

## Null, omitted and unchanged

For startLine, undefined means retain the existing value during validation and omit the update. Null means clear the range start. An explicit numeric value means set a new start. This distinction is common in partial-update APIs and easy to lose when a form library serializes empty fields.

Create a comment with startLine five and line eight. Patch only the body; the range remains. Patch startLine null; the comment becomes a single-line anchor if the endpoint validates. Patch startLine undefined in an in-process fixture; it should behave like omission at this service boundary. Then inspect the HTTP schema to determine which shapes can actually arrive from JSON. JavaScript undefined is not a JSON value, so route behavior and direct service behavior should not be conflated.

## A surviving line number is not a surviving meaning

Suppose a comment says “this branch leaks the transaction” at RIGHT line forty. A new commit replaces the function while keeping a valid diff row at line forty. Structural validation can still succeed. The comment may now be misleading. A stronger reanchoring system could compare context snippets, syntax nodes or a stored diff fingerprint, but each introduces ambiguity and cost.

Design a user review flow that highlights changed context and asks the author to confirm a comment before publication. Distinguish automatically proposed anchors from confirmed anchors. A confidence score for a reanchoring heuristic would still need validation and should not silently convert uncertain matches into trusted comments.

## Head-unchanged early return

If the fetched head equals the stored head, sync returns without revalidating every comment in the inspected method. That is efficient under the assumption that the diff associated with a head is the relevant stable basis. A fixture can verify that the provider file-list method is not called in this path. It should not claim that all cached data is universally immutable without examining the adapter and repository identity contract.

For a changed head, the method prepares parsed patches by file path and updates the session snapshot and comment statuses in a local transaction. A missing file or absent patch makes the anchor not alive. Binary or too-large diffs therefore need a clear user explanation; the absence of a patch is not necessarily deletion of the file.

## Exercise

Build a matrix with initial comment status, anchor alive or missing, sync result and explicit reanchor result. Include a renamed file, an unavailable patch, a surviving line with changed semantics and a cleared range start. Write user-facing messages that preserve the distinction between structural failure and content review.

Submit a proposed semantic-review enhancement with one false-positive and one false-negative example. A false positive maps a comment to the wrong code; a false negative leaves a recoverable comment orphaned. Explain why the product may prefer manual confirmation when the cost of a misleading review is high. The goal is to make uncertainty visible rather than hide it behind automatic status changes.

[Index](README.md) · [Review notes](answers/05-writer-and-diff-review.md)
