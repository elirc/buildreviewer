# 21. A DTO is a promise about what callers can know

The session and comment mapping functions convert database records into shared DTOs. They serialize dates as ISO strings, retain nullable publication fields and derive commentCount from an optional included count. A type assertion in the mapper does not validate arbitrary database strings at runtime. This distinction matters when designing migrations, tests and clients that consume the API.

## Optional input versus nullable output

In a patch request, omitted fields mean leave unchanged, while a nullable field can mean clear a value. In a response, null often means the information is absent or not applicable. The same visual empty form control can represent different intentions. A client must preserve that distinction when building requests, especially for startLine and provider comment identifiers.

Create a contract table for summaryBody, verdict, startLine, publishedAt, githubReviewId and githubCommentId. For each, record whether it can be omitted in a request, null in a response, or derived. Use the actual shared types and route schemas as evidence when implementing the table. The mapping function alone does not define every accepted HTTP input.

## Date serialization

toSessionDto calls toISOString for createdAt and updatedAt and conditionally serializes publishedAt. A database Date value becomes a transport string. The browser may format it for local display, but it should not reinterpret the string as a different identity or concurrency token without an explicit contract. Time display and command confirmation are separate concerns.

Design a mapper test with fixed dates including a nonlocal offset at input construction. Assert the canonical ISO output. Then test null publishedAt. Avoid using the current time in expected strings; a controlled fixture is easier to reason about and removes needless timing flakiness. If malformed database values are possible through a migration or import, decide whether the mapper should fail loudly or a prior validation boundary should reject them.

## The zero comment-count fallback

The mapper uses zero when the optional included count is absent. This can make a DTO look valid even when the query forgot to include the relation count. A zero can therefore mean either “there are no comments” or “this record shape did not include the count,” depending on the caller. That ambiguity is a useful review topic.

Propose a stricter mapper input type requiring the count for list/detail contexts, or a separate DTO shape that explicitly omits unavailable counts. Compare the maintenance cost with the current convenience. A test should deliberately call the mapper with the minimal allowed record shape and explain whether zero is intended. Do not assume a default value is harmless simply because it prevents an exception.

## Runtime validation versus type casts

The mapper casts stored strings to enum-like DTO types. TypeScript accepts that assertion at compile time; it does not check that an unexpected database string belongs to the allowed set. If all writes and migrations enforce the domain, the cast may be a reasonable boundary choice. If legacy or imported data can violate it, a runtime parser may provide clearer failure handling.

Write a proposed validation policy for an unknown session status. Options include rejecting the response, mapping to an explicit unknown state or quarantining the record for repair. Silently treating it as DRAFT would be especially dangerous because that state permits publication. The client should never infer permission from an unrecognized string merely to keep the interface usable.

## Contract evolution exercise

Add a proposed attemptSummary field containing phase and uncertainty reason. Describe how old clients behave when the field appears and how new clients behave when talking to an older server that omits it. A compatible additive field still needs sensible fallback behavior. If the new UI requires stronger evidence than the old server supplies, it should display unavailable information rather than invent it.

Submit mapper fixtures, a nullability table and a compatibility note. The reviewer should see a clear distinction between stored data, transport representation and UI inference. DTO design is part of the publication safety story because callers act on the information the API chooses to expose.

[Index](README.md) · [Review notes](answers/09-contract-workshop.md)
