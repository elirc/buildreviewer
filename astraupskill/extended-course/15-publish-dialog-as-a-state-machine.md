# 15. The publish dialog communicates permission and uncertainty

[PublishModal](../../apps/web/src/features/review/PublishModal.tsx) maintains local summary and verdict state, computes publishable and excluded comments, detects head drift when a live head is available, and disables publication while publishing, drifted, empty or still loading the live head. These are presentation guards. The server must still enforce its own contract because a browser can be stale or bypassed.

## Enumerate the dialog states

Start with liveHeadSha undefined. The button is disabled and indicates that the PR is being checked. When the live head arrives and matches the session, the user can publish if there is a nonblank summary or a publishable comment and no request is active. When the live head differs, the dialog asks the user to sync. During publication, the button remains disabled and its label changes.

Create a truth table for publishing, drifted, nothingToPublish and live-head availability. Do not rely only on one screenshot for the happy path. A regression can enable the button while the live head is still loading or display the wrong reason when several conditions apply. The source's title expression prioritizes drift and emptiness, while the visible label has its own ordering. Review both.

## Local state initialized from props

The component initializes summary and verdict from the session on mount. React useState initialization does not automatically replace local state every time the prop changes. This can be desirable because it preserves an in-progress edit, but it requires a policy when the selected session changes or a refresh brings new server content.

Design two tests: rerender the same session with an updated server summary while the user has local edits, and switch to a different session identity. State the desired behavior before asserting it. A keyed remount, explicit reset or conflict notice could each be appropriate under a clear product contract. Blindly copying every prop change into state can erase user input; never updating can display another session's draft. The lesson is ownership of editable state.

## Excluded and failed comments

The dialog lists DRAFT and FAILED comments as publishable and ORPHANED comments as excluded. It separately warns that failed comments will be retried. A user needs enough information to understand what the command will include. Count-only warnings can be insufficient if a critical comment is excluded without an obvious route to repair it.

Propose a reviewable payload preview with stable local comment identifiers, anchors and transformed severity information. The current list shows selected details and a body preview. If you add exact transformed payload preview, ensure it uses the same transformation contract as the server or explicitly labels any approximation. A preview that differs from the submitted command undermines informed confirmation.

## Closing is not canceling publication

The component's close buttons call onClose. The supplied publishing flag disables the publish button, but the inspected close controls are separate. The parent owns what closing means. Investigate that parent before claiming a close cancels the network request or server work. Even aborting a browser request does not prove the server stopped before creating a remote review.

Design an interaction in which the user closes the dialog after publication begins and later reopens the session. The UI should recover from durable status, show an existing publication if recorded and explain a PUBLISHING state without offering a blind repeat. Preserve the difference between canceling local waiting and canceling a command that may already have crossed an external boundary.

## Accessible feedback as a correctness concern

The dialog declares role dialog and aria-modal. Review focus entry, focus containment, escape behavior, close-button labeling and focus restoration in the rendered application rather than assuming those attributes implement every interaction. This is a proposed accessibility review, not a claim that a browser audit ran during course authoring.

Error feedback should be discoverable when publication fails. A screen-reader user needs to learn that the outcome is ambiguous and that retry is blocked, not merely see a disabled button with no explanation. Keyboard navigation should reach the recovery guidance. These details affect whether the user can act safely on the same state model taught in the backend chapters.

## Deliverable

Submit the boolean truth table, state-ownership policy, close-during-publication flow and a keyboard test script. Include one delayed live-head response and one late publication result. A good review connects UI behavior to durable state and preserves unsaved intent. It does not treat disabled controls as the authoritative protection against duplicate remote effects.

[Index](README.md) · [Review notes](answers/07-adapter-ui-and-secrets.md)
