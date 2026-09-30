# Review notes: writers, coordinates and synchronization

The writer exercise should identify read-then-write boundaries in CommentsService and SessionsService. Source inspection supports a race hypothesis, while an executed barrier test supports a reproduced schedule. A strong answer labels these evidence levels separately. It should not claim the entire application is broken from one method read, nor should it assume an initial DRAFT check freezes later writes.

For create, the awaited anchor check creates a useful controlled pause after status validation. For patch, body-only and reanchoring paths differ but both final updates deserve review. For delete, a comment selected by publication can disappear before finalization under an appropriate unprotected schedule. For session patch, archive-only behavior is a distinct lifecycle policy. For sync, remote reads occur before a later local transaction. A consistent proposed protocol must cover all these writers.

In the sample hunk, the first context row has old ten/new twelve, the deletion old eleven, additions new thirteen and fourteen, and final context old twelve/new fifteen. RIGHT twelve, LEFT eleven, RIGHT thirteen and RIGHT fifteen resolve. LEFT ten does not resolve under the current helper because LEFT accepts deleted rows only. This is a characterization of the implementation, not a universal statement about every diff viewer.

Internal blank context and a trailing split artifact are intentionally different. The final empty string is skipped, while an internal blank line advances both coordinates. A no-newline marker annotates the previous real row without advancing counters. A marker after only a hunk header has no real row to annotate. Tests should inspect coordinates and flags rather than only rendered text.

Multi-line validation checks endpoints and ordering. It does not explicitly enforce same-hunk membership or validate every intermediate coordinate. A proposed contiguous-range rule needs a new contract and tests. Do not rewrite characterization expectations to match the desired rule before establishing what the current function does.

During sync, invalid anchors become ORPHANED; an ORPHANED anchor that validates becomes DRAFT. A valid FAILED comment is not revived by the same sync branch, while explicit validated reanchoring revives FAILED or ORPHANED and clears failReason. A body-only edit does not invoke that reanchoring recovery. Omitted startLine retains the prior value; null clears it. These differences are essential to a correct status matrix.

The semantic-anchor exercise should acknowledge that a valid line number can point to changed code. Automated context matching may help, but it introduces false positives and false negatives. A manual confirmation flow can preserve uncertainty. The reviewer should reject an answer that equates structural validity with proof that the original comment still makes sense.

[Index](../README.md)
