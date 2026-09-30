# 11. Cache keys are claims about identity

GithubService caches pull lists, individual pull metadata and file diffs. Each key includes a different set of identifiers, and each entry has an expiry time. The file-diff key includes headSha. The bound provider is reused according to a key derived from connection ID and updatedAt. These choices encode assumptions about when data and credentials should be considered the same.

## Read one key at a time

A pull-list key is scoped by repository owner and name. An individual pull key adds the pull number. A file key adds both pull number and head SHA. Explain why a file diff cached only by pull number could become stale after new commits. Also explain why a head SHA alone would be an incomplete cache key if repository or pull context affects the fetched representation.

The cached helper returns an unexpired hit unless bypass is requested. After a fetch, it stores a value with a new expiry. If two requests miss simultaneously, the inspected helper does not store an in-flight promise before awaiting the fetch. Both may fetch. That is a performance characteristic worth measuring, not automatically a correctness defect.

## Propose single-flight carefully

A single-flight cache could let concurrent identical reads share one pending fetch. It must remove rejected promises so a transient failure does not become permanently cached. It also needs a policy for cancellation: one caller leaving should not necessarily cancel work still needed by another. The cache key must include every input that changes the result, including credential scope if responses differ across identities.

Use a fake provider with a gate. Start two reads of the same key before releasing the provider. Count calls. Then propose the single-flight implementation and repeat. Add one failed fetch followed by a successful fetch to ensure rejection eviction. Keep this as an isolated design lab rather than modifying the service during documentation expansion.

## Connection changes

The provider binding key uses connection ID and updatedAt. Changing stored credentials through the supported connection workflow should invalidate relevant caches and provider binding. Inspect that workflow before assuming all mutation paths do so. A direct database edit that preserves updatedAt could violate the key's assumptions; whether such edits are supported is part of the operational contract.

Do not log decrypted tokens to diagnose cache identity. Use nonsecret connection identifiers and version markers. A token hint is for display and must not become an authorization credential or a unique cache identity by accident. Two different tokens can share a masked display pattern.

## Publication invalidation

After createReview succeeds, the service removes cached metadata for the pull and its repository's pull list. The file-diff cache is keyed by head and is not removed by those two deletes in the inspected method. Explain why publication may affect review-related metadata while leaving the underlying diff content unchanged. Then identify which claims require knowing the provider representation rather than guessing from the cache key alone.

If createReview throws after the remote side may have accepted, this success-path invalidation may not run. A subsequent cached read can therefore be a poor source for reconciliation unless freshness is explicitly requested. Connect this observation to the earlier evidence contract: an operational decision should know whether its data came from a cache.

## Cache test worksheet

Define cases for fresh hit, expired hit, bypassed hit, concurrent misses, failed fetch, connection rotation and ambiguous publication. For each, predict provider call count, stored entry state and user-visible risk. Separate a performance cost, such as duplicate read calls, from a safety issue, such as using stale data to authorize another remote write.

The final proposal should name a cache ownership boundary and a freshness rule for publication and reconciliation. A good design does not disable all caching simply because one operation needs fresh evidence. It makes the stronger requirement explicit at the operation that needs it and tests that the freshness flag reaches the adapter.

[Index](README.md) · [Review notes](answers/06-cache-and-reliability.md)
