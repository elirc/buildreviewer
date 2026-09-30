# Review notes: cache and fault campaigns

The cache helper stores completed values, not in-flight promises, in the inspected implementation. Two simultaneous misses can therefore fetch twice. This is a performance observation. A single-flight proposal should evict rejected promises and define shared-cancellation behavior. Its key must include every input that changes the result under the supported credential and repository model.

Fresh-head publication bypasses an unexpired cache entry. Ambiguous provider outcomes can skip success-path invalidation, so reconciliation should not infer remote absence from an ordinary cached read. The correct design makes freshness and enumeration completeness explicit where absence matters. Disabling all caching is a broad response that may not address the actual evidence contract.

The bound provider key uses connection ID and update time. A masked token hint is not a unique identity. Supported credential mutation paths should invalidate the relevant state; direct database changes outside that protocol need separate operational treatment. Synthetic tests can prove local invalidation calls, while distributed behavior needs additional evidence if multiple instances or external caches are introduced.

The fault campaign's oracle should be written before the fake. For a timeout after fake acceptance, the harness knows a remote record exists while the service may only know the outcome is uncertain. The expected outward behavior should reflect the service's knowledge. This distinction is central to testing conservative recovery correctly.

Useful mutations include removing the claim predicate, resetting on every exception, splitting finalization writes, skipping freshness and ignoring a failed conditional release. Each should have a named invariant and a failing assertion. A count of passing tests without mutation sensitivity can hide a campaign that never reaches the dangerous boundary.

The operational runbook must not borrow the fake's hidden certainty. Real provider acceptance may require authorized reconciliation reads. A strong handoff states last confirmed phase, durable local state and available remote identity, then names the next observation. It does not authorize a repeat solely from elapsed time or a generic error label.

[Index](../README.md)
