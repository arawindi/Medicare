# MediChannel repair notes

## Implemented in this corrected copy

### Java / PostgreSQL mapping
- Aligned JPA mappings with the supplied 13-table PostgreSQL schema, including encrypted `BYTEA` columns, raw HMAC `BYTEA`, `UUID` booking references, timestamp columns, enum types and `SMALLINT` counters.
- Modelled `patients.user_id` as the shared primary key with the `users` record.
- Added the doctor default fee field required by the existing doctor profile flow and a migration for existing databases.
- AES-256-GCM writes a fresh 12-byte nonce followed by ciphertext and the 128-bit tag; HMAC-SHA256 is stored as raw bytes.

### Appointment / session rules
- Allocate appointment numbers while holding a database row lock and persist the monotonic session counter.
- Never release or reuse an appointment number after cancellation.
- Record `cancelled_at` and preserve appointment history.
- Enforce unpaid patient cancellation at least three hours before the session.
- Add manager session create/edit/delay/cancel and doctor session start/end operations, with overlap protection retained in PostgreSQL.
- Add no-show, check-in, payment and existing-customer same-day physical walk-in flows.
- Restrict manager responses so medical reasons, notes, prescriptions and chat content are not exposed.

### Realtime / security
- Add one-time 30-second WebSocket tickets for browser handshakes.
- Authorize consultation subscriptions and message/typing sends against the patient and treating doctor.
- Publish queue and availability events and persist/user-target notifications.
- Align notification event labels with the frontend.

### Frontend / integration
- Align login handling, same-origin API proxy and token forwarding with HttpOnly cookies.
- Align chat destinations and event handling with the backend STOMP destinations.
- Add live queue subscriptions to doctor and manager displays.
- Prevent mock services from activating in production.
- Add a common forced password-change page for staff accounts.
- Add walk-in and unlinked-doctor-account API contract notes.

## Static checks performed
- 10 JPA entity table mappings and their explicit `@Column` / `@JoinColumn` names were compared with the supplied schema: no missing explicit mapped columns were found.
- `node --check` passed for 170 JavaScript files.
- A Java syntax-oriented scan found no parser-style syntax diagnostics across 62 Java files.

## Checks not completed
- A full Maven compile/test was not run: Maven and a populated Maven dependency cache were unavailable in the inspection environment.
- A full Next.js production build was not run: the npm dependency installation could not complete in the available environment.
- PostgreSQL schema execution, Hibernate `ddl-auto: validate`, live HTTP integration, WebSocket integration and deployed tests were not run because PostgreSQL/Docker and live project services were unavailable.
- Therefore, this package is a corrected implementation copy with static checks, not a claim of verified successful deployment or end-to-end operation.

## Remaining group merge work

This ZIP contains the Member 5 backend contribution, not every backend service promised by the assignment. Merge the endpoints listed in `INTEGRATION-GAPS.md` from the other members before treating the group system as complete.
