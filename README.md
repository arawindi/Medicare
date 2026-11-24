# MediChannel — IT404050 Assignment 2

Hospital channelling and appointment system project workspace.

## Database design

The PostgreSQL database deliverables are in [database/](database/):

- [ERD.md](database/ERD.md) — Mermaid entity relationship diagram.
- [schema.sql](database/schema.sql) — PostgreSQL schema, business constraints, overlap protection, and indexes.
- [seed.sql](database/seed.sql) — fictional local test data.
- [reports.sql](database/reports.sql) — example dashboard aggregate queries.
- [README.md](database/README.md) — setup, booking transaction contract, encryption and privacy notes.

Start with the database README before loading the schema. Seed ciphertext is deliberately non-decryptable test data; use an application seeder with fictional values for a real encryption demonstration. Never commit secrets or real patient information.
