# Hosted MediChannel source and database recovery

**Captured:** 12 December 2026 (UTC). **Repository:** `arawindi/Medicare`, production source commit `64ee149c279b57bc1e2f92dd339535255d72cf4f`.

This repository already contains the deployed **frontend** (`frontend/`, Next.js/React), **backend** (`backend/`, Java 21/Spring Boot), and editable **database schema** (`database/schema.sql` plus migrations and SQL fixtures). Vercel's live frontend and backend production deployments were both traced to this same GitHub commit. **No second independently maintained source tree was found on Vercel.** Vercel does not expose an editable original file tree for these Git-connected deployments; the GitHub repository is the authoritative application source.

## Confirmed hosted resources

| Component | Hosting project | Public endpoint or source |
|---|---|---|
| Frontend | Vercel `medicare` (Next.js) | `https://medicare-arawindi.vercel.app` |
| Backend | Vercel `medichannel-api` (container / Spring Boot) | `https://medichannel-api-arawindi.vercel.app` |
| Backend health | Spring Boot | `https://medichannel-api-arawindi.vercel.app/api/health` |
| Postgres | Neon project `twilight-unit-31627637`, branch `production`, DB `MediChannel` | Use the private Neon connection credentials; never publish a DB URI |
| GitHub | `arawindi/Medicare` | `https://github.com/arawindi/Medicare` |

The Vercel projects both use the GitHub repo's `main` branch. The recorded production commit above is the checkpoint confirmed during the recovery, not a guarantee that all subsequent deployments are identical.

## File inventory

- `frontend/src/` — React components, Next.js routes, API proxy, services and UI screens.
- `frontend/package.json`, `frontend/package-lock.json` — frontend dependency manifest and lockfile.
- `frontend/.env.example` — frontend environment variable *names* and safe local examples.
- `backend/src/` — Spring Boot API controllers, services, entities, repositories, security.
- `backend/pom.xml`, `backend/Dockerfile` — backend dependencies and container build.
- `backend/.env.example` — backend environment variable names and safe placeholders.
- `database/schema.sql` — maintained schema for new databases.
- `database/hosted_public_schema_20261212.sql` — **real schema-only production snapshot** generated using PostgreSQL 18 `pg_dump` with `--schema=public --schema-only --no-owner --no-privileges`. Contains 13 tables, 8 enum types, functions, indexes, and triggers. **No table data or credentials.** Snapshot SHA-256: `1124c977fb8fac699aa62d6436fa5919e871a7440b78e5eef5a3a1e9366a5955`.
- `database/migrations/`, `database/seed.sql`, `database/verify_hosted.sql`, `database/ERD.md` — migrations, synthetic fixtures, verification queries, schema diagram.
- `docs/DEPLOYED_CONFIGURATION.md` — deployment targets and environment *key names*.
- `README.md`, `docs/` — local development and integration documentation.

## Recovery on a clean machine

1. `git clone https://github.com/arawindi/Medicare.git` then `cd Medicare`.
2. Install Node.js 20+, Java 21, Maven 3.9+, PostgreSQL 18 client tools (`psql`, `pg_dump`).
3. Create **a new empty PostgreSQL database**. On a separate, new database only, run `CREATE EXTENSION IF NOT EXISTS btree_gist;`, then run `database/hosted_public_schema_20261212.sql` using `psql -v ON_ERROR_STOP=1`. This snapshot uses `public` and has no rows. **Do not run it on production or a database with application tables.**
4. For an editable schema-first setup instead, use `database/deploy_hosted.sh fresh` and the instructions in `database/HOSTED_SETUP.md`. Choose one fresh-install path; **do not run both**.
5. Provide credentials and AES/HMAC/JWT keys only in local ignored files or the cloud secret settings. Use `backend/.env.example` and `frontend/.env.example`. Never replace keys used to encrypt existing live data with new ones.
6. From `backend/` run `mvn clean verify`; start with `mvn spring-boot:run` in an environment with required variables.
7. From `frontend/` run `npm ci && npm run build`; start with `npm run dev`.
8. On Vercel, configure the two projects with their respective project root directories and *secret environment variables*, then deploy the repository's intended commit.
9. Check health, register a **fictional test patient in an isolated database**, log in, create doctor profiles/sessions using roles, and verify booking, authorization and rollback before promoting to production.

## Security boundaries and limits

- **Not included:** production rows or data export, personally identifiable patient information, staff password hashes, active JWTs, encryption keys, API tokens, DB passwords, deployment cookies, Neon-managed `auth` or `neon_auth` schemas, build caches, `node_modules` or compiled binaries. These must not be added to a public GitHub repository.
- **Not included:** a point-in-time restore of production *data*. A schema-only snapshot can rebuild tables, not recover patient, doctor or appointment records. For disaster recovery, maintain an encrypted private database backup or Neon restore point.
- The Neon database has separate Neon-managed schemas. They belong to the Neon service and were intentionally excluded from the public application-schema dump.
- The snapshot is a schema inspection/reconstruction artifact, **not a migration**; a production upgrade must use reviewed incremental migrations and a tested backup/rollback plan.
- These documents describe a verified source/configuration inventory; they do **not** claim all forms, admin flows, or business processes have passed comprehensive end-to-end tests. The repository's `docs/INTEGRATION-GAPS.md` records known gaps.
- Any remaining GitHub branches or unmerged pull requests are *not* automatically part of the deployed `main` source.

## Exporting the public schema again

From a trusted terminal with a **read-only-capable** database account and an SSL-required *direct* PostgreSQL connection, use a local environment variable (do not print it):

```sh
pg_dump --dbname="$PG_DATABASE_URL" --schema=public --schema-only \
  --no-owner --no-privileges --file=hosted_public_schema.sql
```

Inspect the dump for any application data or secrets before sharing it. Prefer capturing new snapshots on a private branch and reviewing them before merge. The snapshot in this repository has had the `pg_dump` session guard commands removed for easier review; do not use it as a substitute for a secure production backup.
