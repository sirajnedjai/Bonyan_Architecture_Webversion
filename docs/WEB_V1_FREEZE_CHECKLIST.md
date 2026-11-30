# BONYAN Web V1 — development-freeze checklist

**Current decision: NO-GO.** This is separate from pilot or public-launch readiness.

| Criterion | Status | Evidence or remaining action |
|---|---|---|
| Isolation incident investigated and contained | PARTIAL | Cleanup was conditionally authorized but not performed. An encrypted table backup was restored with 52 table row counts matching; MariaDB routine/event metadata is unavailable, so a complete recoverable backup was not established. One synthetic user, profile and reset record remain. |
| Future test isolation | PARTIAL | New tests used a separate socket-only MariaDB instance, restricted per-database credentials, a sanitized application copy, explicit frontend config and a fail-closed request guard. A private network namespace was unavailable; verify the guarded runner is used and avoid the default Vite config for isolated tests. |
| Account recovery | PASS WITH LIMITS | Browser verified request, captured-mail link, valid/invalid/expired/reused token and login behavior; database-session revocation checked through HTTP. |
| Inactive accounts | PASS WITH LIMITS | Administrator-driven suspension and reactivation checked over HTTP with database sessions for four non-admin roles. Existing office, client and assigned-engineer documents were denied after suspension; the office check included a real browser download before suspension. Admin self-deactivation is unsupported; already-running requests may finish. |
| Critical business workflows | PASS WITH LIMITS | Office and independent proposal journeys, team membership, verification, messaging, documents and finance have API evidence; browser checks include an office request, invitation, message, document download, offline payment and complete client/admin support reply and closure. Conversation creation and milestone editing controls were not established and are deferred pending future scope. |
| Cross-user and cross-office access | PARTIAL | Selected project, contract, conversation and actual document denials and unassignment/membership revocation passed. Broader resource and role combinations are unverified. |
| Critical security or data integrity | PARTIAL | No new confirmed critical exploit from this sprint; full security verification is incomplete. Hard-delete cascades remain an operational risk without a found user-facing parent-record hard-delete route. |
| Regression tests | PASS WITH LIMITS | Final isolated run: 68 backend files, 271 tests and 2,632 assertions, zero failures/errors/skips; 76 frontend files, 312 tests, zero reported failures/skips. Typecheck, lint and build passed. Coverage and full browser workflows remain unverified. |
| Release contents reviewed | PARTIAL | [WEB_V1_CANDIDATE_FILES.txt](WEB_V1_CANDIDATE_FILES.txt) was updated. Ten confirmed runtime/generated files are staged for removal from the future tree; local copies are preserved. Runtime session blobs remain in the reachable remote commit and history remediation requires separate approval. Pre-existing source changes and migrations remain subject to final founder review. |
| Reproducibility | PARTIAL | A proposed working-tree export installed locked dependencies offline and built; the final snapshot and results are recorded in the closure report. A reviewed release commit does not yet exist. |
| Known limitations | DOCUMENTED | See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md). |

Founder approval is required before staging additional changes or creating a commit or tag. The founder conditionally authorized incident cleanup, but its backup and restoration prerequisites remain unmet; do not run cleanup until they are satisfied.
