# Hosted PostgreSQL setup for MediChannel

The source of truth is the schema and migration in this repository. This procedure **does not create a database account or deploy the Spring Boot backend**.

## What each SQL file does

- schema.sql: PostgreSQL 15+ schema containing 13 tables, constraints, triggers and indexes; execute once in a new empty database.
- migrations/20261203_add_doctor_default_fee.sql: existing-database upgrade only; do not execute on a freshly initialized schema.
- seed.sql: fictional local data with non-decryptable encrypted fields. Do not put this fixture into production.
- reports.sql: application-facing SELECT statements with named parameters such as :from and :to; it is not a migration.
- verify_hosted.sql: read-only checks of the tables, btree_gist extension, fee column, overlap constraints and audit trigger.

## Import into a new Neon PostgreSQL database

Provision an empty database with the btree_gist extension available. Use the provider's direct, SSL-required PostgreSQL connection URI. Set it privately as the PG_DATABASE_URL environment variable. Do not paste credentials into chat or commit them to GitHub.

From a terminal with psql and Bash installed, in the repository root:

1. Run: bash database/deploy_hosted.sh fresh
2. Run: bash database/deploy_hosted.sh verify

For an existing MediChannel database, take and verify a pg_dump backup first. Then use MEDICHANNEL_BACKUP_CONFIRMED=yes bash database/deploy_hosted.sh migrate. The script refuses fresh installation over existing public tables.

## Connect Spring Boot and Vercel

Host backend/ separately on a Java-compatible service. Its application.yml uses hibernate.ddl-auto=validate: the database must already exist.

Set backend hosting secrets (never public client variables):
- DATABASE_URL: jdbc:postgresql://HOST:5432/DATABASE?sslmode=require
- DATABASE_USERNAME, DATABASE_PASSWORD
- APP_ENCRYPTION_KEY: Base64 of 32 random bytes, retained permanently for existing ciphertext
- APP_HMAC_KEY and JWT_SECRET: different secrets, each at least 32 bytes
- FRONTEND_ORIGIN: https://medicare-arawindi.vercel.app
- INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD for first startup only

In the Vercel medicare project, configure API_URL with the deployed Spring Boot HTTPS origin, USE_MOCK=false, NEXT_PUBLIC_REALTIME=stomp, and NEXT_PUBLIC_WS_URL with the backend wss://.../ws endpoint. Redeploy after setting these values. Do not expose database credentials as NEXT_PUBLIC variables.

Confirm backend GET /api/health, then test real registration and booking. The backend in this repository is the Member 5 contribution. docs/INTEGRATION-GAPS.md lists APIs still awaiting the other members' integration; importing the database does not create missing Java endpoints.
