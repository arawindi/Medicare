# MediChannel — Local Windows Setup

This guide explains how to run the supplied MediChannel project locally on one Windows PC:

- **Frontend:** Next.js 15 / React 19
- **Backend:** Java 21 / Spring Boot 3.4.0
- **Database:** PostgreSQL 15 or newer
- **Local frontend URL:** http://localhost:3000
- **Local API URL:** http://localhost:8080

> **Project scope note:** The supplied archive describes this as the Member 5 backend contribution, not the fully merged group backend. Some frontend features depend on APIs that are still listed as integration gaps in `docs/INTEGRATION-GAPS.md`. A successful local startup does not mean every assignment feature is integrated.

---

## 1. Requirements and downloads

Install the following software:

| Software | Version required/recommended | Official download |
|---|---|---|
| Windows | Windows 10/11 64-bit | — |
| Java JDK | **21** | https://adoptium.net/temurin/releases/?version=21 |
| Apache Maven | **3.9 or newer** | https://maven.apache.org/download.cgi |
| Node.js | **20.9 or newer**; Node.js 22 LTS recommended | https://nodejs.org/en/download |
| PostgreSQL | **15 or newer**; PostgreSQL 17 recommended | https://www.postgresql.org/download/windows/ |
| pgAdmin 4 | Current version (included in the PostgreSQL Windows installer) | https://www.pgadmin.org/download/ |
| Visual Studio Code | Current stable (optional) | https://code.visualstudio.com/ |

The backend `pom.xml` sets Java 21 and Spring Boot 3.4.0. The frontend lockfile resolves Next.js 15.5.29, React 19.3.1, React DOM 19.3.1 and `@stomp/stompjs` 7.5.0. The frontend dependencies require Node.js 20.9 or newer. Use `npm ci` so npm installs the exact versions recorded in `frontend/package-lock.json`.

### Verify the installations

Open a **new PowerShell** window and run:

```powershell
java -version
javac -version
mvn -version
node --version
npm --version
psql --version
```

Confirm Java is version 21, Maven is 3.9+, Node is 20.9+, and PostgreSQL is 15+.

If `java`, `mvn`, `node` or `psql` is not recognised, configure the relevant installer path in Windows Environment Variables and open a new terminal.

---

## 2. Extract the project

Extract `Medicare.rar` to a simple path, for example:

```text
C:\MediChannel
```

The expected important folders are:

```text
C:\MediChannel\
├── backend\
│   ├── pom.xml
│   ├── .env.example
│   └── src\
├── database\
│   ├── schema.sql
│   ├── seed.sql
│   ├── README.md
│   └── migrations\
├── frontend\
│   ├── package.json
│   ├── package-lock.json
│   ├── .env.example
│   └── src\
└── docs\
    └── INTEGRATION-GAPS.md
```

Do not delete the existing project files. Keep a backup before changing configuration.

---

## 3. Create the local PostgreSQL database

Start the PostgreSQL Windows service. You can check it in **Services** (`services.msc`) or in pgAdmin.

The commands below create a dedicated application login and database. Open **SQL Shell (psql)** or a terminal and connect as the PostgreSQL administrator (usually `postgres`). Replace the example database password with a strong password of your own.

```sql
CREATE ROLE medichannel_app LOGIN PASSWORD 'REPLACE_WITH_A_STRONG_PASSWORD';
CREATE DATABASE medichannel OWNER medichannel_app;
```

Connect to the new database as its owner:

```powershell
psql -h localhost -p 5432 -U medichannel_app -d medichannel
```

Set the database timezone:

```sql
ALTER DATABASE medichannel SET timezone TO 'Asia/Colombo';
```

Exit psql with:

```text
\q
```

### Create the schema

From PowerShell, run the following command. It will prompt for the `medichannel_app` password:

```powershell
psql -h localhost -p 5432 -U medichannel_app -d medichannel -v ON_ERROR_STOP=1 -f "C:\MediChannel\database\schema.sql"
```

The schema enables PostgreSQL's `btree_gist` extension for doctor/room scheduling overlap constraints. The database owner must have permission to create this extension. If PostgreSQL reports a permission error, connect to the `medichannel` database as the PostgreSQL administrator and run:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

Then rerun `schema.sql` only if the first schema execution failed before completing. If it partially created tables, inspect the database before retrying; do not blindly rerun a create-only schema against an existing populated database.

### Should you import `seed.sql`?

For a **working local login**, the recommended first setup is to create the schema but **not import `database/seed.sql`**.

The supplied seed file contains deliberately fake, non-decryptable ciphertext/HMAC fixtures. It is useful for limited database/constraint demonstrations, but those records are not valid end-to-end encrypted demo users. It also inserts an ADMIN row; the backend's first-admin startup seeder will not create another ADMIN if an ADMIN role already exists.

If you intentionally want the fixture records, read `database/README.md` first and understand that the fake encrypted fields cannot be decrypted by the application. Do not use the seed accounts in a deployed system.

### Existing database / migration

For a **brand-new database**, use `schema.sql`; do not run the migration afterward unless the project maintainer specifically directs you to.

For an existing MediChannel database that was created from an older schema, the backend README says to apply this migration once:

```text
database\migrations\20261203_add_doctor_default_fee.sql
```

Do not run the create-only schema over a populated database.

---

## 4. Configure backend environment variables

The backend reads its settings from environment variables in `backend/src/main/resources/application.yml`.

**Important:** Spring Boot does not automatically load `backend/.env` or `.env.example`. Setting values in a text file alone will not configure the backend. The easiest local approach is to set the variables in the same PowerShell window before starting Spring Boot.

Open a new PowerShell window and run:

```powershell
cd C:\MediChannel\backend

$env:PORT = "8080"
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/medichannel"
$env:DATABASE_USERNAME = "medichannel_app"
$env:DATABASE_PASSWORD = "REPLACE_WITH_THE_SAME_DATABASE_PASSWORD"
$env:FRONTEND_ORIGIN = "http://localhost:3000"
```

Generate three **different** secrets for the encryption key, HMAC key and JWT signing key. The following PowerShell commands generate them in the current session:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$env:APP_ENCRYPTION_KEY = [Convert]::ToBase64String($bytes)

$env:APP_HMAC_KEY = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:JWT_SECRET = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

The requirements are:

- `APP_ENCRYPTION_KEY`: Base64 encoding of exactly 32 random bytes (AES-256).
- `APP_HMAC_KEY`: a separate secret containing at least 32 UTF-8 bytes.
- `JWT_SECRET`: another separate secret containing at least 32 UTF-8 bytes.

Do not use the same secret for multiple purposes. Do not put real secrets in Git, source files, README files, screenshots or shared project archives.

**Keep the generated AES key unchanged for the lifetime of this local database.** The project does not implement encryption-key versioning or automatic re-encryption. If the key is lost or changed after encrypted records are written, those records may no longer be decryptable. Keep a secure backup of it.

### Configure the first administrator

The project contains `AdminStartupSeeder`. On startup it creates the first ADMIN only when both values are supplied and no ADMIN role already exists in the database.

Set a local admin email and a strong password in the same PowerShell window:

```powershell
$env:INITIAL_ADMIN_EMAIL = "admin@example.local"
$env:INITIAL_ADMIN_PASSWORD = "REPLACE_WITH_A_STRONG_LOCAL_ADMIN_PASSWORD"
$env:INITIAL_ADMIN_NAME = "MediChannel Administrator"
```

Use an email address you can identify as local test data. This is a local development account, not a production identity.

The startup seeder will skip creation if the database already contains any ADMIN. This is why the clean local setup above does not import the fixture `seed.sql`.

---

## 5. Install and run the backend

Keep the backend PowerShell window open with all environment variables set.

From:

```powershell
cd C:\MediChannel\backend
```

Build and verify the backend:

```powershell
mvn clean verify
```

Then start Spring Boot:

```powershell
mvn spring-boot:run
```

The API should listen on:

```text
http://localhost:8080
```

The documented health-check endpoint is:

```text
http://localhost:8080/api/health
```

Keep this terminal running. If startup fails, read the first meaningful error in the terminal. Common causes include an incorrect database password, missing schema, missing environment variable, invalid AES key, or PostgreSQL not running.

---

## 6. Configure and run the frontend

Open a **second PowerShell** window.

```powershell
cd C:\MediChannel\frontend
```

Create `frontend\.env.local` from the supplied example if it does not already exist. Set its contents to:

```env
API_URL=http://localhost:8080
USE_MOCK=false
NEXT_PUBLIC_REALTIME=stomp
NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws
```

These settings direct the Next.js server-side API proxy to the local Spring Boot API and enable STOMP/WebSocket real-time communication. Do not put database credentials or backend signing/encryption secrets in the frontend environment file.

Install the exact locked dependencies:

```powershell
npm ci
```

Start the frontend development server:

```powershell
npm run dev
```

Open the application:

```text
http://localhost:3000
```

Keep this second terminal running too.

---

## 7. Start MediChannel next time

After the initial installation, start the application in this order:

1. Start the PostgreSQL Windows service.
2. Open the backend PowerShell window, set the database and security environment variables (including the **same saved AES/HMAC/JWT keys**), then run `mvn spring-boot:run`.
3. Open the frontend PowerShell window and run `npm run dev`.
4. Browse to http://localhost:3000.

Environment variables set with `$env:...` apply only to that PowerShell process and its child processes. They do not persist after the terminal closes. Store the secrets securely so you can set the same values again. Do not generate a new AES key each time you start the application.

---

## 8. Useful URLs and ports

| Service | Local address |
|---|---|
| MediChannel frontend | http://localhost:3000 |
| Spring Boot API | http://localhost:8080 |
| Backend health check | http://localhost:8080/api/health |
| PostgreSQL | localhost:5432 |
| WebSocket endpoint | ws://localhost:8080/ws |

---

## 9. Troubleshooting

### `mvn` is not recognised

Install Apache Maven 3.9+ and add its `bin` directory to the Windows `Path`. Open a new PowerShell window and verify with `mvn -version`.

### `java` is not recognised or the wrong Java version appears

Install JDK 21. Set `JAVA_HOME` to the JDK 21 installation directory and add `%JAVA_HOME%\bin` to the system `Path`. Open a new terminal.

### PostgreSQL connection refused

- Check that the PostgreSQL Windows service is running.
- Confirm the server listens on port `5432`.
- Check `DATABASE_URL`, `DATABASE_USERNAME` and `DATABASE_PASSWORD`.
- Confirm the database is named `medichannel`.

### `relation ... does not exist` or Hibernate schema validation fails

The database schema is missing or does not match the backend entities. For a new empty database, run `database/schema.sql` as described above. Do not use `ddl-auto` to create the schema; this project configures Hibernate with `ddl-auto: validate`.

### `btree_gist` permission or extension error

Create the extension in the `medichannel` database using a PostgreSQL administrator:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

Then ensure the schema setup has completed.

### Invalid AES key / Base64 key error

`APP_ENCRYPTION_KEY` must decode from Base64 to exactly 32 bytes. Generate it using the PowerShell instructions in Section 4. Use the same key on every restart for this database.

### Frontend cannot reach the backend

- Confirm the backend is running on port `8080`.
- Confirm `frontend\.env.local` contains `API_URL=http://localhost:8080`.
- Confirm the backend has `FRONTEND_ORIGIN=http://localhost:3000`.
- Restart the Next.js development server after changing `.env.local`.

### WebSocket / real-time features do not connect

Confirm these frontend values:

```env
USE_MOCK=false
NEXT_PUBLIC_REALTIME=stomp
NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws
```

Also confirm the backend is running and that the browser is using the local frontend URL.

### Port 3000 or 8080 is already in use

Close the other application using the port, or configure a different port consistently in the frontend/backend settings. If you change the backend port, also update `API_URL` and `NEXT_PUBLIC_WS_URL`.

---

## 10. Known project limitations

The supplied `docs/INTEGRATION-GAPS.md` lists functionality that still needs to be merged from other group members. It specifically identifies missing or incomplete integration for:

- Patient profile read/update APIs.
- Completed consultation summary API.
- Patient feedback submission and manager feedback moderation.
- Manager notice management.
- Manager dashboard/report APIs.
- Admin user-management, audit and dashboard APIs.
- Full permission, ownership and account-lock integration tests.

Therefore, some pages or workflows may not work even when both servers start correctly. These are project integration gaps, not necessarily local installation problems.

The supplied `docs/REPAIR-NOTES.md` also states that full Maven tests, a full Next.js production build, PostgreSQL schema execution and live HTTP/WebSocket end-to-end tests were not completed in the inspection environment. Verify these locally before treating the application as production-ready.

---

## 11. Security reminders

- Use fictional data only for local testing.
- Never commit `.env`, `.env.local`, passwords, database credentials or cryptographic keys.
- Do not use the seed fixture accounts in a deployed system.
- Do not change the AES encryption key after creating encrypted data unless all protected values are safely re-encrypted.
- Do not expose JWTs or encryption/HMAC keys to browser JavaScript.
- This local development setup is not a production deployment guide.

---

## Project-specific reference files

For more detail, consult:

- `backend/README.md` — backend configuration, endpoints and implementation scope.
- `database/README.md` — schema, seed data, migration and data-security rules.
- `docs/INTEGRATION-GAPS.md` — APIs/features still needing group integration.
- `docs/REPAIR-NOTES.md` — implemented corrections and checks not yet completed.
- `frontend/API_CONTRACT.md` and `frontend/API_CONTRACT_REALTIME.md` — frontend/backend API and real-time contracts.
