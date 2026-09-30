# 23. Keep the learning contract useful as the code changes

A source-grounded course can become stale when the application evolves. Maintenance should preserve the distinction between historical behavior, current behavior and proposed work. This chapter gives a review procedure for updating the learning material after a real implementation change without rewriting history or inheriting old test claims.

## Start from a changed boundary

Suppose a future patch adds an immutable attempt table. Identify which chapters' claims change: snapshot design may move from proposal to implementation, reconciliation gains stronger evidence, DTOs may expose phase information and migration exercises may become historical. Do not simply replace every mention of proposal with implemented. Read the actual patch and verify which parts were completed.

Keep a small source map listing file, symbol, claim and last inspection date or content hash. A hash change is a prompt to review, not proof that the claim is false. A file can change formatting without altering behavior, or an invariant can move to another module. The maintenance process should focus on meaning rather than automatically regenerating prose from file timestamps.

## Reproduce before updating an answer

If a test now fails because a writer race was fixed, first verify the new desired behavior. Update the exercise to explain the historical counterexample and the current enforcement mechanism. Preserve the old schedule as a regression case if it still teaches why the fix exists. Removing every trace of the old failure can make the new conditional predicate look unnecessary to a future maintainer.

If behavior changes unintentionally, do not edit the answer key merely to match the new output. Compare the change with the stated contract and product intent. A course can reveal a regression, but it should record that finding honestly rather than forcing either code or prose to win automatically. The independent oracle remains the business invariant.

## Triage a failed test

Classify failures into environment, fixture, implementation, contract and nondeterminism. An unavailable temporary database is an environment issue. A fixture with an invalid anchor can prevent a publication test from reaching its intended fault point. A changed error code may be a contract update or a regression. A race test that passes only with a longer sleep likely has a schedule-control problem.

For each class, name a next observation. Environment failures need connection and tool evidence. Fixture failures need a trace showing the precondition that failed. Implementation failures need the smallest reproducing case. Contract failures need a product decision and updated acceptance criteria. Nondeterminism needs a controlled barrier or a better-scoped assertion. This triage avoids broad test reruns that produce more noise without answering the question.

## Keep execution evidence dated and scoped

When a learner runs the isolated Python model, record the command, exit result and model scope. When a developer runs API tests with a disposable database, record that environment and which tests ran. Historical course verification files remain historical. Copying their success count into a new report would imply a rerun that did not happen.

Do not require a full application suite for every prose correction. Verification should match the change. A corrected relative link needs link validation. A changed code sample needs execution or compilation if it is presented as runnable. A revised concurrency claim needs source and test evidence at the relevant boundary. This keeps maintenance practical without lowering the standard of truthfulness.

## Review exercise

Take a hypothetical patch that changes comment mapping to return an explicit unresolved list. List every lesson, fixture, DTO explanation and support message that needs review. Then take a patch that only renames a local variable in the parser. Explain why the maintenance effort differs. The source map should guide both cases without treating every change as a complete course rewrite.

Submit a maintenance checklist with concrete triggers and a sample evidence entry. The checklist should be short enough to use during a real pull request. Its purpose is to keep the course an accurate engineering aid, not create paperwork that nobody follows.

[Index](README.md) · [Review notes](answers/09-contract-workshop.md)
