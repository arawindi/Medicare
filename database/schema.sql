-- MediChannel PostgreSQL diyana
-- PostgreSQL 15+. Application-managed AES-256-GCM encryption is expected.
-- Ciphertext columns contain the 12-byte GCM nonce followed by ciphertext and tag.
-- Never place encryption/JWT/database secrets in this repository.

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE account_role AS ENUM ('CUSTOMER', 'DOCTOR', 'MANAGER', 'ADMIN');
CREATE TYPE session_type AS ENUM ('PHYSICAL', 'ONLINE');
CREATE TYPE session_status AS ENUM ('SCHEDULED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE appointment_status AS ENUM ('BOOKED', 'ARRIVED', 'IN_CONSULTATION', 'COMPLETED', 'NO_SHOW', 'CANCELLED');
CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID');
CREATE TYPE payment_method AS ENUM ('CASH', 'CARD');
CREATE TYPE notification_type AS ENUM ('THREE_AWAY', 'CALLED', 'SESSION_DELAYED', 'SESSION_CANCELLED', 'CONSULTATION_STARTED');
CREATE TYPE feedback_status AS ENUM ('PENDING', 'APPROVED', 'HIDDEN');

CREATE TABLE users (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role                 account_role NOT NULL,
    full_name_enc        BYTEA NOT NULL,
    email_enc            BYTEA NOT NULL,
    email_hmac           BYTEA NOT NULL UNIQUE,
    nic_enc              BYTEA,
    nic_hmac             BYTEA UNIQUE,
    date_of_birth_enc    BYTEA,
    phone_enc            BYTEA,
    address_enc          BYTEA,
    password_hash        VARCHAR(100) NOT NULL,
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    failed_login_count   SMALLINT NOT NULL DEFAULT 0 CHECK (failed_login_count BETWEEN 0 AND 5),
    locked_until         TIMESTAMPTZ,
    last_login_at        TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_staff_or_customer_nic CHECK (
        (role = 'CUSTOMER' AND nic_enc IS NOT NULL AND nic_hmac IS NOT NULL
         AND date_of_birth_enc IS NOT NULL AND phone_enc IS NOT NULL AND address_enc IS NOT NULL)
        OR
        (role <> 'CUSTOMER' AND nic_enc IS NULL AND nic_hmac IS NULL
         AND date_of_birth_enc IS NULL AND phone_enc IS NULL AND address_enc IS NULL)
    ),
    CONSTRAINT users_password_hash_bcrypt CHECK (password_hash LIKE '$2%')
);

CREATE TABLE patients (
    user_id    BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
    gender     VARCHAR(20) NOT NULL CHECK (gender IN ('FEMALE', 'MALE', 'OTHER', 'PREFER_NOT_TO_SAY')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE specialisations (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE doctors (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id              BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    specialisation_id    BIGINT NOT NULL REFERENCES specialisations(id) ON DELETE RESTRICT,
    slmc_registration_no VARCHAR(30) NOT NULL UNIQUE,
    name_search_tokens   BYTEA[] NOT NULL DEFAULT '{}',
    qualifications       TEXT NOT NULL,
    default_fee_lkr      NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (default_fee_lkr >= 0),
    bio                  TEXT,
    is_public            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT doctors_qualifications_not_blank CHECK (length(trim(qualifications)) > 0)
);

CREATE TABLE rooms (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(80) NOT NULL UNIQUE,
    location   VARCHAR(160),
    is_active  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    doctor_id               BIGINT NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    room_id                 BIGINT REFERENCES rooms(id) ON DELETE RESTRICT,
    session_type            session_type NOT NULL,
    starts_at               TIMESTAMPTZ NOT NULL,
    ends_at                 TIMESTAMPTZ NOT NULL,
    max_patients            SMALLINT NOT NULL CHECK (max_patients BETWEEN 1 AND 60),
    minutes_per_patient     SMALLINT NOT NULL CHECK (minutes_per_patient BETWEEN 5 AND 30),
    fee_lkr                 NUMERIC(10,2) NOT NULL CHECK (fee_lkr >= 0),
    delay_minutes           INTEGER NOT NULL DEFAULT 0 CHECK (delay_minutes >= 0),
    status                  session_status NOT NULL DEFAULT 'SCHEDULED',
    last_appointment_number SMALLINT NOT NULL DEFAULT 0,
    now_serving_number      SMALLINT NOT NULL DEFAULT 0,
    created_by              BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT sessions_time_order CHECK (ends_at > starts_at),
    CONSTRAINT sessions_room_by_type CHECK (
        (session_type = 'PHYSICAL' AND room_id IS NOT NULL)
        OR (session_type = 'ONLINE' AND room_id IS NULL)
    ),
    CONSTRAINT sessions_number_counters CHECK (
        last_appointment_number BETWEEN 0 AND max_patients
        AND now_serving_number BETWEEN 0 AND max_patients
        AND now_serving_number <= last_appointment_number
    ),
    CONSTRAINT sessions_doctor_no_overlap EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    ) WHERE (status <> 'CANCELLED'),
    CONSTRAINT sessions_room_no_overlap EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    ) WHERE (room_id IS NOT NULL AND status <> 'CANCELLED')
);

CREATE TABLE appointments (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id            BIGINT NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
    patient_id            BIGINT NOT NULL REFERENCES patients(user_id) ON DELETE RESTRICT,
    appointment_number    SMALLINT NOT NULL CHECK (appointment_number BETWEEN 1 AND 60),
    booking_reference     UUID NOT NULL UNIQUE,
    reason_for_visit_enc  BYTEA NOT NULL,
    status                appointment_status NOT NULL DEFAULT 'BOOKED',
    payment_status        payment_status NOT NULL DEFAULT 'PENDING',
    payment_method        payment_method,
    checked_in_at         TIMESTAMPTZ,
    booked_by             BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelled_at          TIMESTAMPTZ,
    CONSTRAINT appointments_number_unique UNIQUE (session_id, appointment_number),
    CONSTRAINT appointments_payment_method_required CHECK (
        (payment_status = 'PENDING' AND payment_method IS NULL)
        OR (payment_status = 'PAID' AND payment_method IS NOT NULL)
    ),
    CONSTRAINT appointments_cancel_timestamp CHECK (
        (status = 'CANCELLED' AND cancelled_at IS NOT NULL)
        OR (status <> 'CANCELLED' AND cancelled_at IS NULL)
    )
);

CREATE FUNCTION validate_appointment_write() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE
    allowed_capacity SMALLINT;
BEGIN
    SELECT max_patients INTO allowed_capacity
    FROM sessions WHERE id = NEW.session_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'session does not exist';
    END IF;
    IF NEW.appointment_number > allowed_capacity THEN
        RAISE EXCEPTION 'appointment number exceeds session capacity';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NEW.status <> OLD.status THEN
            IF NOT (
                (OLD.status = 'BOOKED' AND NEW.status IN ('ARRIVED', 'IN_CONSULTATION', 'CANCELLED', 'NO_SHOW'))
                OR (OLD.status = 'ARRIVED' AND NEW.status IN ('IN_CONSULTATION', 'CANCELLED', 'NO_SHOW'))
                OR (OLD.status = 'IN_CONSULTATION' AND NEW.status IN ('COMPLETED', 'CANCELLED'))
            ) THEN
                RAISE EXCEPTION 'invalid appointment status transition';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER appointments_validate_write
    BEFORE INSERT OR UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION validate_appointment_write();

-- Allocated queue numbers and their appointment identity are permanent history.
CREATE FUNCTION protect_appointment_allocation() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.session_id <> OLD.session_id
       OR NEW.patient_id <> OLD.patient_id
       OR NEW.appointment_number <> OLD.appointment_number
       OR NEW.booking_reference <> OLD.booking_reference THEN
        RAISE EXCEPTION 'appointment allocation identity cannot be changed';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER appointments_allocation_immutable
    BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION protect_appointment_allocation();

CREATE FUNCTION protect_session_counters() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.last_appointment_number < OLD.last_appointment_number THEN
        RAISE EXCEPTION 'allocated appointment numbers cannot be released or reused';
    END IF;
    IF NEW.now_serving_number < OLD.now_serving_number THEN
        RAISE EXCEPTION 'now-serving number cannot move backwards';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER sessions_counters_monotonic
    BEFORE UPDATE ON sessions
    FOR EACH ROW EXECUTE FUNCTION protect_session_counters();

-- Allocate numbers in a transaction: lock the session row, check capacity/cut-off,
-- increment last_appointment_number, then insert. Cancelled numbers stay allocated.
CREATE UNIQUE INDEX appointments_one_active_per_patient_session
    ON appointments (session_id, patient_id)
    WHERE status IN ('BOOKED', 'ARRIVED', 'IN_CONSULTATION');

CREATE TABLE consultations (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id    BIGINT NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE RESTRICT,
    doctor_id         BIGINT NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    started_at        TIMESTAMPTZ,
    ended_at          TIMESTAMPTZ,
    diagnosis_enc     BYTEA,
    advice_enc        BYTEA,
    prescription_enc  BYTEA,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT consultations_time_order CHECK (ended_at IS NULL OR (started_at IS NOT NULL AND ended_at >= started_at))
);

CREATE TABLE chat_messages (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consultation_id  BIGINT NOT NULL REFERENCES consultations(id) ON DELETE RESTRICT,
    sender_user_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    message_enc      BYTEA NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    type           notification_type NOT NULL,
    session_id     BIGINT REFERENCES sessions(id) ON DELETE RESTRICT,
    appointment_id BIGINT REFERENCES appointments(id) ON DELETE RESTRICT,
    message        VARCHAR(300) NOT NULL,
    read_at        TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT notifications_have_subject CHECK (session_id IS NOT NULL OR appointment_id IS NOT NULL)
);

CREATE TABLE feedback (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id  BIGINT NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE RESTRICT,
    patient_id      BIGINT NOT NULL REFERENCES patients(user_id) ON DELETE RESTRICT,
    doctor_id       BIGINT NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment_enc     BYTEA,
    status          feedback_status NOT NULL DEFAULT 'PENDING',
    moderated_by    BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    moderated_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_moderation_fields CHECK (
        (status = 'PENDING' AND moderated_by IS NULL AND moderated_at IS NULL)
        OR (status <> 'PENDING' AND moderated_by IS NOT NULL AND moderated_at IS NOT NULL)
    )
);

CREATE TABLE notices (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title         VARCHAR(160) NOT NULL,
    body          TEXT NOT NULL,
    is_published  BOOLEAN NOT NULL DEFAULT FALSE,
    published_at  TIMESTAMPTZ,
    starts_at     TIMESTAMPTZ,
    ends_at       TIMESTAMPTZ,
    created_by    BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT notices_time_order CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
    CONSTRAINT notices_publish_timestamp CHECK (NOT is_published OR published_at IS NOT NULL)
);

CREATE TABLE audit_logs (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id    BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    action      VARCHAR(80) NOT NULL,
    target_type VARCHAR(60),
    target_id   VARCHAR(80),
    ip_address  INET,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    details     JSONB NOT NULL DEFAULT '{}'::JSONB,
    CONSTRAINT audit_details_object CHECK (jsonb_typeof(details) = 'object')
);

CREATE FUNCTION prevent_audit_log_mutation() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs are append-only';
END;
$$;

CREATE TRIGGER audit_logs_no_update_or_delete
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

CREATE FUNCTION prevent_history_delete() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'historical records cannot be deleted';
END;
$$;

CREATE TRIGGER appointments_no_delete
    BEFORE DELETE ON appointments FOR EACH ROW EXECUTE FUNCTION prevent_history_delete();
CREATE TRIGGER sessions_no_delete
    BEFORE DELETE ON sessions FOR EACH ROW EXECUTE FUNCTION prevent_history_delete();
CREATE TRIGGER consultations_no_delete
    BEFORE DELETE ON consultations FOR EACH ROW EXECUTE FUNCTION prevent_history_delete();
CREATE TRIGGER chat_messages_no_delete
    BEFORE DELETE ON chat_messages FOR EACH ROW EXECUTE FUNCTION prevent_history_delete();

-- Keep update timestamps consistent for ORM and JDBC changes alike.
CREATE FUNCTION touch_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

CREATE TRIGGER users_touch_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER sessions_touch_updated_at
    BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER appointments_touch_updated_at
    BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER consultations_touch_updated_at
    BEFORE UPDATE ON consultations FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER notices_touch_updated_at
    BEFORE UPDATE ON notices FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE INDEX sessions_search_idx ON sessions (starts_at, session_type, status);
CREATE INDEX sessions_doctor_schedule_idx ON sessions (doctor_id, starts_at DESC);
CREATE INDEX doctors_name_search_tokens_idx ON doctors USING GIN (name_search_tokens);
CREATE INDEX appointments_patient_history_idx ON appointments (patient_id, created_at DESC);
CREATE INDEX appointments_session_status_idx ON appointments (session_id, status, appointment_number);
CREATE INDEX chat_messages_consultation_time_idx ON chat_messages (consultation_id, created_at);
CREATE INDEX notifications_unread_idx ON notifications (user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX feedback_doctor_status_idx ON feedback (doctor_id, status, created_at DESC);
CREATE INDEX audit_logs_time_action_idx ON audit_logs (occurred_at DESC, action);

COMMIT;