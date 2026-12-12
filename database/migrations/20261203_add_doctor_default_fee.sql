-- Run once against an existing MediChannel database before deploying this backend.
BEGIN;

ALTER TABLE doctors
    ADD COLUMN IF NOT EXISTS default_fee_lkr NUMERIC(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'doctors_default_fee_nonnegative'
          AND conrelid = 'doctors'::regclass
    ) THEN
        ALTER TABLE doctors
            ADD CONSTRAINT doctors_default_fee_nonnegative CHECK (default_fee_lkr >= 0);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_touch_updated_at ON users;
CREATE TRIGGER users_touch_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
DROP TRIGGER IF EXISTS sessions_touch_updated_at ON sessions;
CREATE TRIGGER sessions_touch_updated_at BEFORE UPDATE ON sessions
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
DROP TRIGGER IF EXISTS appointments_touch_updated_at ON appointments;
CREATE TRIGGER appointments_touch_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
DROP TRIGGER IF EXISTS consultations_touch_updated_at ON consultations;
CREATE TRIGGER consultations_touch_updated_at BEFORE UPDATE ON consultations
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
DROP TRIGGER IF EXISTS notices_touch_updated_at ON notices;
CREATE TRIGGER notices_touch_updated_at BEFORE UPDATE ON notices
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

COMMIT;
