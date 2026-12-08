# ZOJ shared code language service

This lazy Monaco adapter is used by the Contest and Problems submission editors.
It imports Monaco types only: consumers retain their one local Monaco instance,
their workers, controlled source state, draft storage and submission rules.
No language-service state is a prerequisite for submitting code.

Applications supply an opaque principal/context, the exact catalog profile,
Monaco language and canonical filename, plus an authenticated ticket callback.
Ticket issuance and renewal use the application's existing authorization path.
Tickets are carried in the first WebSocket authentication frame and renewal
frames, never a URL, browser storage or log. Gateway URLs must use `/lsp/ws` and
HTTPS applications require WSS. Production feature flags default to disabled.

Each model has a separate session. Account, resource, profile or model changes
dispose the connection and markers. Font/height changes do not replace models.
Changes use UTF-16 positions and monotonically increasing versions. Cancellation,
bounded requests and stale response/diagnostic rejection apply to every provider.
Definitions are limited to the current document. Server commands, arbitrary file
reads and workspace edits are never run. Documentation is escaped to plain text.
Only versioned, current diagnostics are shown; unversioned diagnostics are dropped.

The analysis limit is 1 MiB UTF-8; oversized source is retained without truncation.
Connection failures leave the normal editor and submit controls usable. Reconnect
attempts are bounded. A gateway idle close stays asleep until another edit or an
explicit reconnect. Authorization renewal honors the gateway's actual expiry.

The gateway advertises only qualified runtime profiles. In particular, do not
enable Monaco's bundled TypeScript 5.9 language service for judged TypeScript 4.2.
Unsupported or unprovisioned profiles show a small status instead of a fake check.
