# MediChannel Spring Boot backend (Member 5)

This folder contains the Member 5 backend contribution for the IT404050 MediChannel group assignment. It uses Java 21, Spring Boot 3.4, Spring Web, Spring Security, Spring Data JPA, PostgreSQL, STOMP/WebSockets and Caffeine caching.

## Prerequisites

- Java 21
- Maven 3.9+ (or Docker)
- PostgreSQL 15+
- The matching MediChannel `database/schema.sql`

## Database

For a brand-new local database, run `database/schema.sql`, then `database/seed.sql` from the companion project. The schema requires permission to create the PostgreSQL `btree_gist` extension for doctor/room overlap constraints.

For an existing MediChannel database, do **not** rerun the create-only schema. Apply the versioned migration `database/migrations/20261203_add_doctor_default_fee.sql` once to add the doctor default fee and timestamp triggers.

The SQL seed file intentionally contains fake ciphertext/HMAC fixtures. Those encrypted fields cannot be decrypted by this application and are not suitable for a live demo. Use fictional records created through the application (or a local-only seeder that uses the configured converter) for a real end-to-end demo and encryption evidence.

## Configuration

Copy `.env.example` as a private reference, but note that Spring Boot does not automatically read `.env` files. Export these variables in your shell or set them in Render's environment settings:

- `DATABASE_URL` — JDBC URL, for example `jdbc:postgresql://localhost:5432/medichannel`
- `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `FRONTEND_ORIGIN` — exact Next.js origin, e.g. `http://localhost:3000`
- `APP_ENCRYPTION_KEY` — Base64 encoding of exactly 32 random bytes (AES-256)
- `APP_HMAC_KEY` — a different secret with at least 32 UTF-8 bytes
- `JWT_SECRET` — another secret with at least 32 UTF-8 bytes
- `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, optional `INITIAL_ADMIN_NAME`

Generate key material locally; never paste actual key values into Git, source files, README files or screenshots. Example commands:

```bash
openssl rand -base64 32   # APP_ENCRYPTION_KEY
openssl rand -hex 32      # APP_HMAC_KEY (64 ASCII hex characters)
openssl rand -hex 32      # JWT_SECRET (64 ASCII hex characters)
```

The AES converter writes `12-byte nonce || ciphertext || 16-byte GCM tag` into PostgreSQL `BYTEA`. HMAC-SHA256 email/NIC digests are stored as raw 32-byte `BYTEA`. The prototype does not implement encryption-key versioning; keep the AES key unchanged for the lifetime of the local database unless all encrypted fields are re-encrypted.

## Run locally

From this folder:

```bash
mvn clean verify
mvn spring-boot:run
```

The API listens on port `8080` by default. `GET /api/health` is the health check. Hibernate uses `ddl-auto: validate`; the database schema must match the entities and enum types.

Alternatively, build/run with Docker from this folder:

```bash
docker build -t medichannel-api .
docker run --rm -p 8080:8080 --env-file .env medichannel-api
```

Set the environment variables described above before starting the container.

## Member 5 functionality included

- Atomic physical/online appointment booking with a locked session counter; appointment numbers are monotonic and cancelled numbers are never reused.
- Patient cancellation for unpaid BOOKED appointments at least three hours before the session.
- Doctor session listing, start/end, call-next, complete and no-show operations.
- Manager session create/edit/delay/cancel, with overlap protection in PostgreSQL.
- Manager doctor profiles, specialisation and room catalogue endpoints.
- Reception check-in/payment and same-day physical walk-in booking for an existing registered CUSTOMER (NIC, phone and name must match the encrypted account).
- AES-256-GCM encrypted personal/medical fields, keyed HMAC-SHA256 email/NIC lookup, bcrypt password hashes and server-side role/ownership checks.
- Single-use 30-second WebSocket tickets, private online consultation topics, chat length checks, queue/availability events and user-targeted notifications.

Walk-in reception deliberately does not capture or return the medical reason for visit because the assignment prohibits managers from seeing it. The backend stores only a generic encrypted system placeholder for that non-public booking path.

## Frontend integration

The Next.js frontend should use its same-origin `/api/proxy/*` route, which reads the HTTP-only `mc_token` cookie and forwards it as a bearer token. Do not expose the JWT to browser JavaScript. WebSocket clients request a fresh one-use ticket from `POST /api/ws-ticket` (through the frontend proxy) and connect to `/ws?ticket=...`.

For local frontend development use:

```env
API_URL=http://localhost:8080
USE_MOCK=false
NEXT_PUBLIC_REALTIME=stomp
NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws
```

In production use the deployed API origin and `wss://<render-host>/ws`; set `FRONTEND_ORIGIN` to the exact Vercel origin.

## Scope caveat

This archive is the Member 5 backend contribution, not the complete group backend. Admin user-management/audit APIs, patient profile endpoints, completed consultation-summary/feedback endpoints, manager feedback/notices moderation and dashboard/report APIs must be merged from the assigned team members. See `docs/INTEGRATION-GAPS.md` in the combined project.
