# Review notes: adapter, credentials and dialog

The adapter composition table should show that 404 maps to NOT_FOUND, which is not one of the publication service's recognized definite-rejection codes. After a review attempt begins, that mapped error can lead to ambiguity. In contrast, the explicitly recognized unauthorized, forbidden and rate-limit codes follow the release path. The answer should describe local composition without certifying every upstream response's semantics.

A comment-list failure after successful createReview is swallowed by the adapter's best-effort mapping block. It returns the review ID with incomplete mappings. This is different from failure of the create call itself. The path-and-line matching predicate can reuse a posted match for multiple local comments under a duplicate-anchor fixture; a stronger proposal must detect ambiguity and preserve the already-created review.

For header parsing, missing reset metadata and malformed reset metadata are different cases. A proposed mapper should preserve the primary error classification even when optional timing information cannot be parsed. Tests should use synthetic SDK errors and should not rely on real rate limits to trigger the branch.

The cryptographic wrapper tests should check round trip, independent randomized encryptions, wrong-key failure and tamper rejection. They should not compare one fixed ciphertext or use actual credentials. Redaction tests cover only the patterns exercised. A helper's existence is not proof that every log sink invokes it. Masked hints are display aids, not authorization or identity tokens.

For the dialog, undefined live head disables publication even if the draft otherwise has content. Local summary and verdict state are initialized from props and need an explicit policy for later prop changes. Closing the modal is not proof of server cancellation. Recovery should read durable status and preserve uncertainty about an in-flight external effect.

An accessibility review should test focus and announcements in the rendered application. role dialog and aria-modal alone do not prove complete keyboard behavior. A good error flow makes ambiguous status and recovery guidance available to all users. The backend remains authoritative even when the UI correctly disables the button.

[Index](../README.md)
