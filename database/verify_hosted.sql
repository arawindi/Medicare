-- MediChannel hosted PostgreSQL: read-only schema verification.
BEGIN READ ONLY;
DO $verification$
DECLARE missing_tables text;
BEGIN
  SELECT string_agg(t.name, ', ' ORDER BY t.name) INTO missing_tables
  FROM unnest(ARRAY[
    'users','patients','specialisations','doctors','rooms','sessions',
    'appointments','consultations','chat_messages','notifications',
    'feedback','notices','audit_logs'
  ]) AS t(name)
  WHERE to_regclass('public.' || quote_ident(t.name)) IS NULL;

  IF missing_tables IS NOT NULL THEN
    RAISE EXCEPTION 'Missing MediChannel tables: %', missing_tables;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname='btree_gist') THEN
    RAISE EXCEPTION 'Missing btree_gist extension';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='doctors' AND column_name='default_fee_lkr'
  ) THEN
    RAISE EXCEPTION 'Missing doctors.default_fee_lkr column';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.sessions'::regclass AND conname='sessions_doctor_no_overlap'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.sessions'::regclass AND conname='sessions_room_no_overlap'
  ) THEN
    RAISE EXCEPTION 'Missing session overlap constraint';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid='public.audit_logs'::regclass
      AND tgname='audit_logs_no_update_or_delete' AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Missing audit history protection trigger';
  END IF;
END;
$verification$;
SELECT 'SCHEMA_VERIFIED' AS result, current_database() AS database_name,
       count(*) AS medi_channel_tables
FROM information_schema.tables
WHERE table_schema='public'
  AND table_type='BASE TABLE'
  AND table_name = ANY(ARRAY[
    'users','patients','specialisations','doctors','rooms','sessions',
    'appointments','consultations','chat_messages','notifications',
    'feedback','notices','audit_logs'
  ]);
COMMIT;
