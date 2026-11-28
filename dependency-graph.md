# MediChannel Database Dependency Graph

This document describes the execution order and database dependencies for the
MediChannel PostgreSQL database.

GitHub renders the Mermaid diagrams in this Markdown file automatically.

## 1. SQL file execution order

Run the SQL files in this order:

```text
schema.sql  ->  seed.sql  ->  report.sql
```

```mermaid
flowchart TD
    A["schema.sql<br/>Create database structure"] --> B["seed.sql<br/>Insert fictional demo data"]
    B --> C["report.sql<br/>Run administrative reports"]

    A -. "Creates tables, types, functions,<br/>triggers, indexes and constraints" .-> B
    B -. "Provides sample records for testing" .-> C
```

| File | Responsibility | Prerequisite |
|---|---|---|
| `schema.sql` | Creates PostgreSQL types, tables, constraints, functions, triggers and indexes | PostgreSQL 15+ database |
| `seed.sql` | Inserts fictional test records and advances identity sequences | `schema.sql` |
| `report.sql` | Runs reporting queries using date/time and limit parameters | `schema.sql`; useful demo results require `seed.sql` |

**Important:** `report.sql` contains parameter placeholders such as `:from`, `:to`,
`:today`, and `:limit`. Supply these through the application or SQL client that
supports named parameters; plain PostgreSQL does not interpret these placeholders
by itself.

## 2. Table-level foreign-key dependency graph

An arrow points from the referenced parent table to the table that depends on it.
A dashed arrow indicates a nullable/optional foreign-key relationship.

```mermaid
flowchart TD
    USERS["USERS"]
    PATIENTS["PATIENTS"]
    SPECIALISATIONS["SPECIALISATIONS"]
    DOCTORS["DOCTORS"]
    ROOMS["ROOMS"]
    SESSIONS["SESSIONS"]
    APPOINTMENTS["APPOINTMENTS"]
    CONSULTATIONS["CONSULTATIONS"]
    CHAT_MESSAGES["CHAT_MESSAGES"]
    NOTIFICATIONS["NOTIFICATIONS"]
    FEEDBACK["FEEDBACK"]
    NOTICES["NOTICES"]
    AUDIT_LOGS["AUDIT_LOGS"]

    USERS --> PATIENTS
    USERS --> DOCTORS
    SPECIALISATIONS --> DOCTORS

    DOCTORS --> SESSIONS
    ROOMS -. "optional room_id" .-> SESSIONS
    USERS -. "optional created_by" .-> SESSIONS

    SESSIONS --> APPOINTMENTS
    PATIENTS --> APPOINTMENTS
    USERS -. "optional booked_by" .-> APPOINTMENTS

    APPOINTMENTS --> CONSULTATIONS
    DOCTORS --> CONSULTATIONS

    CONSULTATIONS --> CHAT_MESSAGES
    USERS --> CHAT_MESSAGES

    USERS --> NOTIFICATIONS
    SESSIONS -. "optional session_id" .-> NOTIFICATIONS
    APPOINTMENTS -. "optional appointment_id" .-> NOTIFICATIONS

    APPOINTMENTS --> FEEDBACK
    PATIENTS --> FEEDBACK
    DOCTORS --> FEEDBACK
    USERS -. "optional moderated_by" .-> FEEDBACK

    USERS --> NOTICES
    USERS -. "optional actor_id" .-> AUDIT_LOGS
```

### Relationship notes

- `PATIENTS.user_id` and `DOCTORS.user_id` reference `USERS.id`.
- `DOCTORS.specialisation_id` references `SPECIALISATIONS.id`.
- `SESSIONS` depends on `DOCTORS`; its room and creator references are optional.
- `APPOINTMENTS` depends on `SESSIONS` and `PATIENTS`; `booked_by` is optional.
- `CONSULTATIONS` depends on `APPOINTMENTS` and `DOCTORS`.
- `CHAT_MESSAGES` depends on `CONSULTATIONS` and `USERS`.
- `NOTIFICATIONS` depends on `USERS`; its session and appointment references are optional.
- `FEEDBACK` depends on `APPOINTMENTS`, `PATIENTS`, and `DOCTORS`; its moderator reference is optional.
- `NOTICES` depends on `USERS` through `created_by`.
- `AUDIT_LOGS` has an optional `actor_id` reference to `USERS`.

The database schema also defines uniqueness, check constraints, triggers and
exclusion constraints. Those rules are not all represented by foreign-key arrows.

## 3. Seed-data insertion dependency order

The seed script inserts records in the following order so referenced parent
records exist before their dependent records are inserted.

```mermaid
flowchart TD
    U["1. users"]
    P["2. patients"]
    SP["3. specialisations"]
    D["4. doctors"]
    R["5. rooms"]
    S["6. sessions"]
    A["7. appointments"]
    C["8. consultations"]
    CM["9. chat_messages"]
    N["10. notifications"]
    F["11. feedback"]
    NO["12. notices"]
    AL["13. audit_logs"]
    SQ["14. Set identity sequences"]

    U --> P
    U --> D
    SP --> D
    D --> S
    R --> S
    U --> S
    S --> A
    P --> A
    U --> A
    A --> C
    D --> C
    C --> CM
    U --> CM
    U --> N
    S --> N
    A --> N
    A --> F
    P --> F
    D --> F
    U --> F
    U --> NO
    U --> AL

    P --> SQ
    SP --> SQ
    D --> SQ
    R --> SQ
    S --> SQ
    A --> SQ
    C --> SQ
    CM --> SQ
    N --> SQ
    F --> SQ
    NO --> SQ
    AL --> SQ
```

The diagram shows logical prerequisites. The actual `INSERT` statements in
`seed.sql` are executed in the numbered order shown above. Identity sequences
are advanced at the end, before `COMMIT`.

## 4. Report query dependencies

The following diagram maps each query in `report.sql` to the tables it reads.

```mermaid
flowchart LR
    subgraph T["Database tables"]
        SESSIONS["sessions"]
        APPOINTMENTS["appointments"]
        DOCTORS["doctors"]
        FEEDBACK["feedback"]
    end

    subgraph Q["report.sql queries"]
        Q1["1. Appointments per day<br/>and session type"]
        Q2["2. Physical vs online counts"]
        Q3["3. No-show rate"]
        Q4["4. Paid appointment revenue"]
        Q5["5. Top doctors"]
        Q6["6. Average doctor rating"]
        Q7["7. Today's session status"]
    end

    SESSIONS --> Q1
    APPOINTMENTS --> Q1

    SESSIONS --> Q2
    APPOINTMENTS --> Q2

    SESSIONS --> Q3
    APPOINTMENTS --> Q3

    SESSIONS --> Q4
    APPOINTMENTS --> Q4

    DOCTORS --> Q5
    SESSIONS --> Q5
    APPOINTMENTS --> Q5

    FEEDBACK --> Q6

    SESSIONS --> Q7
    APPOINTMENTS --> Q7
```

| Query | Tables used |
|---|---|
| 1. Appointments per day and session type | `sessions`, `appointments` |
| 2. Physical vs online counts | `sessions`, `appointments` |
| 3. No-show rate | `appointments`, `sessions` |
| 4. Paid appointment revenue | `appointments`, `sessions` |
| 5. Top doctors | `doctors`, `sessions`, `appointments` |
| 6. Average doctor rating | `feedback` |
| 7. Today's session status | `sessions`, `appointments` |

## 5. Important database implementation notes

- The schema uses PostgreSQL 15+ and enables the `btree_gist` extension.
- Sensitive user and clinical fields are stored as encrypted `BYTEA` values.
  Encryption and decryption are application-managed; the schema does not perform
  end-to-end encryption itself.
- The seed data is fictional demo/test data. Its cipher bytes and HMAC values
  are deliberately fake fixtures and must not be treated as valid encrypted data.
- The seed file's shared password hash is for local-only testing. Never use its
  accounts or credentials in production.
- The schema enforces core foreign keys and database constraints. Application
  authorization, ownership checks, WebSocket authorization and field-level
  privacy remain Spring Boot service responsibilities.
- Reports should not include patient names, reasons for visits, consultation
  data or chat content. Keep report outputs limited to the administrative
  aggregates and identifiers required by the application.

## 6. Suggested GitHub location

Save this file in the repository as:

```text
database/
├── schema.sql
├── seed.sql
├── report.sql
└── dependency-graph.md
```

This keeps the database structure, demo data, reporting queries and their
dependency documentation together.
