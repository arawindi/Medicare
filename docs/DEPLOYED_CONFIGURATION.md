# Deployed MediChannel configuration inventory

Captured on **2026-12-12** from the connected Vercel and Neon accounts. This document records **only environment variable names, intended targets, and nonsecret infrastructure IDs**. Values of credentials and signing/encryption secrets are never copied into this repository.

## Production links and source linkage

| Purpose | Vercel project | Framework | URL |
| --- | --- | --- | --- |
| Next.js/React frontend | `medicare` | `nextjs` | https://medicare-arawindi.vercel.app |
| Java Spring Boot API | `medichannel-api` | `container` | https://medichannel-api-arawindi.vercel.app |

Both production deployments reported `READY` and linked to GitHub `arawindi/Medicare`, `main`, commit `64ee149c279b57bc1e2f92dd339535255d72cf4f`.

The code that Vercel builds comes from **the same GitHub repository**. The source is already under `frontend/` and `backend/` and should remain in Git; Vercel's deployment APIs do not provide an editable independent source tree for the Git-originated deployments.

## Frontend project environment variables

| Name | Target | Confidentiality |
| --- | --- | --- |
| `API_URL` | production, preview | Non-public server-side API origin (not a browser variable) |
| `USE_MOCK` | production, preview | Must be `false` for real backend requests |
| `NEXT_PUBLIC_REALTIME` | production | Public realtime mode selection |
| `NEXT_PUBLIC_WS_URL` | production | Browser-visible secure websocket endpoint |

See `frontend/.env.example` for safe development placeholders. Browser-visible `NEXT_PUBLIC_*` values **must never contain secrets**.

## Backend project environment variables

| Name | Target | Confidentiality |
| --- | --- | --- |
| `DATABASE_URL` | production | Private PostgreSQL JDBC/connection URL |
| `DATABASE_USERNAME` | production | Private PostgreSQL user |
| `DATABASE_PASSWORD` | production | **Secret** |
| `APP_ENCRYPTION_KEY` | production | **Secret: existing AES-GCM ciphertext cannot be read if this is lost/rotated incorrectly** |
| `APP_HMAC_KEY` | production | **Secret: existing lookup digests depend on it** |
| `JWT_SECRET` | production | **Secret: token-signing key** |
| `FRONTEND_ORIGIN` | production | Nonsecret canonical allowed origin |
| `INITIAL_ADMIN_NAME` | production | Bootstrap setting |
| `INITIAL_ADMIN_EMAIL` | production | Sensitive admin bootstrap setting |
| `INITIAL_ADMIN_PASSWORD` | production | **Secret, first-admin bootstrap only** |

During this review, the backend project also had **branch-specific preview variables** for `fix/registration-http-405` (private Neon QA connection, test environment keys, and `FRONTEND_ORIGIN`). These are preview-only test settings. Do not copy them into production or commit their values.

## Neon database

| Item | Verified value |
| --- | --- |
| Project ID | `twilight-unit-31627637` |
| Production branch | `production` (`br-restless-sunset-bdbx5zac`) |
| Application database | `MediChannel` |
| PostgreSQL version | 18.7 when captured |
| Application schema | `public` |
| Schema snapshot | `database/hosted_public_schema_20261212.sql` |

The production instance also includes Neon-provided `auth`/`neon_auth` schemas. Those are provider-managed and are deliberately omitted from the source-controlled **application** schema snapshot. **Never commit live rows**, patient/user encrypted payloads, credential values, or database connection strings. A schema snapshot alone does not back up records.

## Recreating a deployment from GitHub

1. Ensure the Vercel account has access to the connected GitHub repository and create/link **two projects**. Configure the frontend using the `frontend/` directory as its application root and backend with `backend/` as its application root. These are the project source directories; current Vercel project API output did not expose the configured `rootDirectory`, so verify the dashboard's **Root Directory** setting rather than assuming it was automatically restored.
2. Use a **separate new** PostgreSQL database (or a new Neon branch) and the process in `docs/HOSTED_RECOVERY_GUIDE.md`. For the checked-in hosted schema snapshot, install the `btree_gist` extension first and use an otherwise empty `public` schema.
3. Set each Vercel environment variable in its corresponding project settings. Obtain secrets from the authorized secret store, **not from this Git checkout**. Never use ephemeral QA keys against production records.
4. Deploy the desired reviewed Git commit. Check `/api/health`, the public catalogue, registration, login, and each role-specific workflow against test accounts and a test DB before production promotion.

## Validation limits

- Confirmed Vercel deployment metadata and presence of the environment variable **keys**, not the correctness of all their values.
- Confirmed the live `public` PostgreSQL schema using `pg_dump --schema-only` without data.
- This inventory is **not** a credential backup or a substitute for a tested full recovery plan.
