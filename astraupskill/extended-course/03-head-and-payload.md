# 3. Head confirmation is part of the command

A review comment is interpreted against a version of a pull request. The current service compares the freshly retrieved provider head with the session head and with the head confirmed by the caller. These are three observations made by different parts of the system. Agreement is necessary to proceed through this guard. A familiar title or an unchanged pull-request number is not a substitute for agreement on the commit.

## Three heads, three responsibilities

The session head records the version used by the local review session. The caller's confirmed head records the version the user approved for publication. The provider's freshly fetched head records what the external system reports at the time of the check. If any required comparison fails, the service throws HEAD_SHA_DRIFT before attempting createReview. It then follows the pre-attempt rollback path.

Suppose the session and browser both contain H1 while the provider reports H2. The browser is internally consistent with the session, but both are stale relative to the provider. Suppose the session has already synchronized to H2 while a second browser tab submits H1. The provider and session agree, but the user confirmation is stale. Both cases deserve rejection, although their user explanations should emphasize different next steps.

Now suppose all three are H2 at the check and the provider head moves to H3 immediately afterward. The guard does not freeze the external pull request. Inspect the payload: it includes commitId derived from the session head. The actual semantics of accepting that payload belong to the provider contract. In this local course, do not extrapolate a live provider guarantee from the existence of a preflight check or from a fake implementation.

## Fresh reads and cached reads

[GithubService](../../apps/api/src/modules/github/github.service.ts) accepts a freshness flag on getPull. Publication passes true. Read the cached helper and follow the bypass argument. A bypass skips returning a still-valid cached entry and performs the fetch. The resulting value can still be placed in the cache for subsequent readers. This is different from disabling the cache globally.

Create a characterization test with a cached H1 and a fake provider reporting H2. A normal getPull may observe H1 within the configured lifetime. The publication check must obtain H2 through the fresh path. Assert provider call count and the returned head, not elapsed wall-clock time. Use a controlled clock or a deliberately populated cache if a test seam allows it. Avoid waiting for the cache to expire; that tests a different behavior.

## Build the exact payload

The current method selects comments whose status is DRAFT or FAILED. It constructs a body using appendTally, prefixes comment bodies according to severity, and includes path, line and side. A multiline comment adds start_line and start_side when startLine is present. These transformations mean the provider payload is not simply the raw form state copied over a network.

Choose three local comments: one draft single-line comment, one failed multiline comment, and one published comment. Predict which identifiers enter the payload. Write the exact expected anchor fields for the multiline comment. Then change startLine from a value to null. The optional fields disappear; they should not be assumed equivalent to explicitly sending null without checking the provider adapter's serialization behavior.

The returned commentIds map may omit a local identifier. The finalization code records null for that comment's provider identifier while still marking it published. That is a concrete current behavior, not a claim that every remote comment can always be individually reconciled. A follow-up design could distinguish “published with mapping unavailable” in diagnostics. Any such proposal needs to preserve the fact that the overall review may already exist.

## Payload review exercise

Write a fixture with a nonempty summary and no publishable comments. Predict whether the command is empty. Then use a whitespace-only summary and one failed comment. Finally use whitespace-only summary and only published comments. Explain the validation outcome for all three. The exercise checks the actual conjunction in the guard rather than a vague rule that “reviews need comments.”

Inspect the self-review guard. It uses the stored connection login, the session's PR author, and the verdict. Describe the local comparison and the allowed COMMENT case. Do not broaden it into a comprehensive authorization policy; this guard addresses a specific provider-facing restriction. If connection lookup returns no record, later provider setup can still fail, so passing this guard does not establish publishability.

## Practical artifact

Produce a payload worksheet containing initial session fields, selected comments, transformed body, transformed anchors, and expected remote call count. Include one stale-head counterexample and one cache counterexample. A reviewer should be able to compare the worksheet to the source without running the application. If you add an executable fixture later, keep synthetic repositories and comment bodies so the lab never publishes a real review.

[Course index](README.md) · [Answers](answers/02-failure-classification.md)
