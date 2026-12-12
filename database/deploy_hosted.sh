#!/usr/bin/env bash
# Apply MediChannel SQL only to a database you have provisioned.
# Keep PG_DATABASE_URL private; never commit it or print it in logs.
set -euo pipefail
mode="${1:-verify}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ "$mode" != "fresh" && "$mode" != "migrate" && "$mode" != "verify" ]]; then
  echo "Usage: $0 fresh|migrate|verify" >&2; exit 2
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "Install the PostgreSQL psql client first." >&2; exit 2
fi
if [[ -z "${PG_DATABASE_URL:-}" ]]; then
  echo "Set PG_DATABASE_URL in your private environment first." >&2; exit 2
fi
if [[ ! "$PG_DATABASE_URL" =~ ^postgres(ql)?:// ]]; then
  echo "Expected a PostgreSQL URI, not a JDBC URL." >&2; exit 2
fi
psql_run() {
  psql --no-psqlrc --set ON_ERROR_STOP=1 "$PG_DATABASE_URL" "$@"
}
if [[ "$mode" == "fresh" ]]; then
  n="$(psql_run --tuples-only --no-align --quiet --command "SELECT (SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE') + (SELECT count(*) FROM pg_type t JOIN pg_namespace ns ON ns.oid=t.typnamespace WHERE ns.nspname='public' AND t.typname IN ('account_role','session_type','session_status','appointment_status','payment_status','payment_method','notification_type','feedback_status'));" | tr -d '[:space:]')"
  if [[ "$n" != "0" ]]; then
    echo "Refusing to initialize: the public schema is not empty." >&2
    exit 3
  fi
  echo "Applying fresh MediChannel schema..."
  psql_run --file "$here/schema.sql"
elif [[ "$mode" == "migrate" ]]; then
  if [[ "${MEDICHANNEL_BACKUP_CONFIRMED:-}" != "yes" ]]; then
    echo "Back up your existing database, then set MEDICHANNEL_BACKUP_CONFIRMED=yes." >&2
    exit 3
  fi
  existing="$(psql_run --tuples-only --no-align --quiet --command "SELECT to_regclass('public.users') IS NOT NULL AND to_regclass('public.doctors') IS NOT NULL;" | tr -d '[:space:]')"
  if [[ "$existing" != "t" ]]; then
    echo "Refusing migration: existing MediChannel tables not found." >&2
    exit 3
  fi
  echo "Applying the existing-database migration..."
  psql_run --file "$here/migrations/20261203_add_doctor_default_fee.sql"
fi
echo "Verifying all 13 MediChannel tables and database rules..."
psql_run --file "$here/verify_hosted.sql"
echo "Schema verification completed."
