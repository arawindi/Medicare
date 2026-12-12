# MediChannel — corrected integrated project (IT404050 Assignment 2)

This package combines the corrected frontend, PostgreSQL schema and the supplied Member 5 Spring Boot backend contribution.

## Project structure

- `frontend/` — Next.js 15 / React 19 UI, API proxy and STOMP client.
- `backend/` — Java 21 / Spring Boot 3.4 Member 5 API contribution.
- `database/` — PostgreSQL schema, fictional seed fixtures, ERD, report SQL and migration.
- `docs/INTEGRATION-GAPS.md` — frontend APIs that still need to be supplied by other group members.
- `docs/REPAIR-NOTES.md` — summary of the corrections and verification limits.

## Hosted deployment source and schema recovery (2026-12-12)

This repository is the verified source for the connected Vercel **medicare** frontend and **medichannel-api** backend deployments. The **public application schema only** (13 tables, 8 enums, associated constraints, triggers, and indexes) has been exported from the hosted Neon PostgreSQL 18 database into `database/hosted_public_schema_20261212.sql`; no production rows, passwords, tokens, or encryption/database credentials are included.

- [Hosted recovery guide](docs/HOSTED_RECOVERY_GUIDE.md) — project structure, safe restore, backup limitations, deployment steps.
- [Deployed configuration inventory](docs/DEPLOYED_CONFIGURATION.md) — live project links and required environment **variable names**, no secret values.
- [Schema-only snapshot](database/hosted_public_schema_20261212.sql) — rebuild in a new empty database only; not an in-place migration or a backup of live records.

## Local setup

1. Install Java 21, Maven 3.9+, Node.js 20+, npm and PostgreSQL 15+.
2. Create a new PostgreSQL database and run `database/schema.sql`, then `database/seed.sql`. For an existing database, apply only the matching migration in `database/migrations/`; do not rerun the create-only schema.
3. Configure backend environment variables using `backend/.env.example`. Spring Boot does not automatically load `.env`; export the variables or configure them in your IDE/hosting provider.
4. From `backend/`, run `mvn clean verify`, then `mvn spring-boot:run`.
5. Copy `frontend/.env.example` to `frontend/.env.local` and set `API_URL` to the Spring Boot URL plus the WebSocket URL.
6. From `frontend/`, run `npm ci`, then `npm run dev`.

The frontend API helper sends HTTP requests through its same-origin proxy. The proxy forwards the HttpOnly `mc_token` cookie as a bearer token to Spring Boot. Browser JavaScript must not receive the JWT directly.

## Important notes

- Never commit real environment variables, passwords, encryption keys, JWT secrets, database credentials or patient data.
- AES key: Base64 encoding of exactly 32 random bytes. HMAC and JWT secrets must be distinct secrets of at least 32 UTF-8 bytes.
- AES-GCM ciphertext is stored as PostgreSQL `BYTEA` (`12-byte nonce || ciphertext || 16-byte tag`). HMAC-SHA256 digests are raw 32-byte `BYTEA` values.
- The SQL seed contains synthetic ciphertext/HMAC fixtures for schema demonstration. Those fixture ciphertext values are not decryptable with the application key. Create fictional demo people through the application when demonstrating encryption.
- Do not enable mock services in a production deployment. The frontend currently allows mock behaviour only in development and disables it in production.
- This is not yet the complete group submission: see `docs/INTEGRATION-GAPS.md` for endpoints assigned to other team members and pending group merge work.
