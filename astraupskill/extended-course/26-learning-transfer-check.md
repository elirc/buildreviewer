# 26. Transfer the publication lesson to a new boundary

The final check asks whether the learner can apply the method without copying ReviewDeck's status names. Use a synthetic document-signing service as an analogy: a local application stores a draft, an external service creates a signed artifact, and the local application records the returned artifact ID. This is an exercise only; no signing integration is implemented or recommended by the course.

## Map the concepts

Identify the local command identity, editable draft identity, external artifact identity and user confirmation. Draw the external side effect outside the local database transaction. Define a local in-flight gate and a completed state. Explain which parts of the ReviewDeck method transfer directly and which depend on the new provider contract.

The transferable ideas include conditional admission, immutable intended payload, distinction between observed response and durable effect, and evidence-based reconciliation. The nontransferable details include ReviewDeck's exact error codes, comment anchor semantics and provider review mapping. Reusing a 422 policy without checking the signing provider's contract would be an unjustified transfer.

## Design one unsafe retry

Suppose the external service creates the artifact but the local commit fails. A developer resets the local draft state and retries. Explain the possible duplicate artifact and how a local database rollback failed to prevent it. Then consider a provider that truly enforces a caller-supplied idempotency key. State the additional contract details needed: scope, retention, changed-payload behavior and response recovery.

Do not stop at the phrase “use an idempotency key.” The provider must enforce it for the relevant operation, and the caller must retain and reuse the same key for the same intended command. Generating a new key for every network retry creates new operations. Reusing a key for edited content can produce a conflict or an incorrect association depending on the contract.

## Return to ReviewDeck

Explain why the current local attempt gate is valuable even without a provider-enforced key. It limits normal repeated attempts after uncertainty and creates a place for reconciliation. It does not prove globally unique remote creation under every writer or manual intervention. The course's narrow claims should now feel like useful precision rather than excessive caution.

Choose one future ReviewDeck change and write its acceptance criterion using the transferred method. For example, an attempt ledger must preserve the exact confirmed payload and associate recovery decisions with that attempt. A stale operator decision must fail conditionally. A late edit must either be rejected or stored as a distinct unsent revision under the chosen policy.

## Final oral assessment

In five minutes, explain the successful path, the ambiguous path, one current source limitation and one proposed improvement. Use a concrete session and comment example. Your listener should understand why a browser error can coexist with a published review and why the next action is sometimes investigation rather than retry.

A passing answer identifies the systems that own each durable write, names the evidence needed to recover and states what tests actually establish. An excellent answer also explains the cost of blocked progress and proposes a recovery workflow that restores progress without discarding uncertainty. That balance is the central engineering skill developed by this course.

## A final vocabulary check

Use claim to mean conditional permission for one local attempt, rather than proof of remote acceptance. Use snapshot to mean retained content at a defined version, rather than a fresh read of mutable rows. Use reconciliation to mean associating observations and making an evidence-based recovery decision, rather than resetting a status until the button works. Use retry to mean another execution whose identity and safety conditions are explicitly defined.

Ask the learner to replace each term with a concrete operation in the inspected source or proposed design. If they cannot, the term is hiding a gap. For example, a proposed snapshot needs a storage location and immutable payload contract. A proposed reconciliation needs evidence sources, actor authority and a conditional write. A retry needs a statement about whether the previous remote effect is absent, already associated or still unknown.

Finish by writing one sentence that the evidence supports and one broader sentence it does not support. This small exercise prevents vocabulary from outrunning understanding. The aim is a dependable explanation that another engineer can test, challenge and improve.

[Index](README.md)
