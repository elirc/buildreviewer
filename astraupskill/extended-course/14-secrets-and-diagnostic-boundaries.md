# 14. Diagnose publication without exposing credentials

The application stores an encrypted provider token and decrypts it inside GithubService. [The crypto module](../../apps/api/src/common/crypto.ts) derives a key from APP_SECRET, uses AES-256-GCM with a random IV, and serializes IV, ciphertext and authentication tag. [The redaction helper](../../apps/api/src/common/redact.ts) replaces several token-shaped patterns and authorization-like text. This chapter reviews those local mechanisms and their limits; it does not provide a broad security certification.

## Trace a secret's lifetime

Draw the path from a token entered in settings through verification, encrypted storage, decryption and provider construction. Mark every place plaintext exists in memory. Encryption at rest does not mean plaintext never exists, because the provider needs a usable credential. The relevant question is whether plaintext crosses unintended boundaries such as logs, DTOs, screenshots or general error details.

Inspect the code paths before making a blanket claim that secrets are safe. A helper's existence proves only that the helper exists. To establish protection, find its call sites and identify which diagnostic sinks use it. An exception message can include provider data, and a logger can serialize an object rather than a string. A string redactor does not automatically cover every structured logging path.

## Test cryptographic behavior with synthetic values

Use clearly fake tokens in a disposable unit test. Encrypting the same plaintext twice should normally produce different serialized payloads because IVs are random, while both should decrypt to the original value under the same key. Tampering with ciphertext or the authentication tag should cause decryption failure. A wrong key should also fail. These tests examine the local wrapper's behavior, not the quality of a user's APP_SECRET or deployment configuration.

Do not assert an exact ciphertext string. Randomness makes that a brittle and inappropriate oracle. Assert round-trip behavior, component structure and tamper rejection. A test that only checks the output differs from input is far too weak: an irreversible hash or a broken encoding could satisfy that assertion without implementing the needed contract.

## Display hints are not identities

maskToken returns a prefix and final characters for display. The comment describes a limited hint, but the implementation should be examined with short synthetic strings and different token prefixes. For a very short input, prefix and suffix regions can overlap or reveal more of the original than a casual reader expects. This is a characterization exercise; do not use real secrets to discover the behavior.

A display hint is not a unique token identity. Two credentials may share the same visible suffix. It should not be used as a cache key, authorization decision or audit proof that a particular credential performed an action. The provider-binding key uses connection identity and update time instead, which has its own assumptions discussed in the cache chapter.

## Redaction coverage and false confidence

The helper recognizes specific token prefixes and an authorization pattern. Create fixtures for each recognized shape, mixed case in an authorization label, quoted JSON-like text and unrelated ordinary prose. Also include a synthetic secret shape outside the listed patterns. The expected lesson is that pattern coverage is finite. A successful test on three token formats does not imply arbitrary credentials are scrubbed.

Redaction can also remove too much. An ordinary sentence containing an authorization-like label may be altered. For diagnostics this may be acceptable, but the behavior should be known. Avoid using the redacted string as a source of application truth; it is a display or logging transformation. Preserve structured error categories separately so diagnosis does not depend on parsing a modified message.

## Incident exercise

A developer proposes logging the entire provider request and response to debug an ambiguous publication. Review the proposal. Identify which fields are needed to correlate the attempt, which fields contain private review content and which may contain credentials or headers. Propose an allowlisted event shape containing phase, session or attempt ID, repository reference, provider review ID when known and sanitized error category.

Keep the event useful. Removing every identifier makes correlation impossible. Copying every field makes exposure likely. The design should let an operator answer whether the provider call began, returned an identifier and reached local finalization without reading a token or full review body. If content inspection is necessary for reconciliation, it should occur through an authorized evidence view with a defined retention policy, not an indiscriminate log dump.

## Assessment

Submit a secret-flow diagram, synthetic test matrix, redaction coverage table and revised diagnostic event. State which call sites were actually inspected. A strong answer distinguishes encryption, masking and redaction: they solve different problems and none replaces authorization. It also avoids presenting local wrapper tests as proof of the entire deployment's security posture.

[Index](README.md) · [Review notes](answers/07-adapter-ui-and-secrets.md)
