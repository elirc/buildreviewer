# 9. A comment anchor belongs to a side of a diff

[The shared diff module](../../packages/shared/src/diff.ts) serves both rendering and API anchor validation. It converts a unified patch into hunks and typed rows with old and new line coordinates. To review its behavior, stop thinking of a displayed row as one universal line number. Deleted text belongs to the old file, added text belongs to the new file, and context advances both coordinate systems.

## Trace a hunk manually

Take a hunk beginning at old line ten and new line twelve. Its first row is context, followed by one deleted row, two added rows and another context row. The first context has old ten and new twelve. The deleted row has old eleven and no new coordinate. The added rows have new thirteen and fourteen without old coordinates. The final context has old twelve and new fifteen.

Write the counters before and after each row. A parser bug that increments both counters for a deletion will misplace later anchors even if the displayed text looks correct. A UI screenshot is therefore not sufficient evidence of coordinate correctness. Tests should inspect typed row fields and validate anchors against those fields.

The hunk header stores counts, defaulting an omitted count to one. The parser initializes counters from the header and then advances them according to row prefixes. It tolerates text before the first recognized hunk. It does not, in the inspected function, use the header counts to reject every malformed body length. Describe that tolerance accurately; parsing a patch is not the same as validating the entire unified-diff grammar.

## Side semantics in this implementation

findRow accepts RIGHT for added or context rows using newLine. LEFT matches deleted rows using oldLine. It does not accept context rows on LEFT in the current function. This is a concrete implementation policy that a learner should test rather than infer from a general description of Git diffs.

Use the manually traced hunk to predict five anchors: RIGHT twelve, LEFT eleven, RIGHT thirteen, LEFT ten and RIGHT fifteen. Four involve visible rows, but LEFT ten refers to a context coordinate that the current LEFT predicate excludes. Explain the result from the source without claiming it is the only possible provider policy. If a provider accepts a broader set, adapting the local contract requires deliberate tests and UI changes.

## Empty lines and end-of-file markers

The parser treats a blank internal line as context, while skipping an empty final split artifact produced by a trailing newline. That distinction prevents a trailing separator from creating an extra row. A backslash-prefixed marker annotates the previous real row with noNewlineAtEof and does not advance either coordinate.

Construct fixtures with an empty context line in the middle, a trailing newline, no trailing newline and an end-of-file marker after a deletion. Predict row counts and coordinates. Then add a marker immediately after a hunk header with no real row. The code finds no prior nonheader row to annotate. A test should establish that this does not invent a line or crash.

## Multi-line anchor limits

validateAnchor requires startLine to be strictly less than line when supplied, and requires both endpoints to resolve on the same requested side. It does not explicitly walk every intermediate line or enforce that endpoints lie in the same hunk. That is a useful characterization boundary. A range with valid endpoints separated by an omitted region may pass the local check even though a stronger policy might reject it.

Create two hunks with valid RIGHT endpoints far apart and ask whether the current helper returns true for the spanning range. Label the result as current behavior. Then propose a stricter contiguous-range contract and list the extra information or checks needed. Do not silently change the expected result to the desired behavior in a characterization test.

## Artifact

Produce a coordinate table, a side-validity matrix and three malformed-or-edge fixtures. Include expected results before executing a test. A reviewer should see exactly which claims concern the current parser and which concern a proposed provider-compatible validation policy. The learning outcome is precision about coordinates and boundaries, not memorizing a single patch string.

[Index](README.md) · [Review notes](answers/05-writer-and-diff-review.md)
