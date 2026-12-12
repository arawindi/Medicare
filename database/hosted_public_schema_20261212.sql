-- MediChannel production public-schema snapshot (schema only, no rows)
-- Generated using PostgreSQL 18 pg_dump on 2026-12-12.
-- Does not include credentials, account records, patient data or Neon-managed auth schemas.
-- Restore ONLY to a new, empty database with a preexisting public schema.

--
-- PostgreSQL database dump
--


-- Dumped from database version 18.7 (1a43115)
-- Dumped by pg_dump version 18.7 (Ubuntu 18.7-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- public schema is created by PostgreSQL for new databases; reuse it.


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--



--
-- Name: account_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.account_role AS ENUM (
    'CUSTOMER',
    'DOCTOR',
    'MANAGER',
    'ADMIN'
);


--
-- Name: appointment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.appointment_status AS ENUM (
    'BOOKED',
    'ARRIVED',
    'IN_CONSULTATION',
    'COMPLETED',
    'NO_SHOW',
    'CANCELLED'
);


--
-- Name: feedback_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.feedback_status AS ENUM (
    'PENDING',
    'APPROVED',
    'HIDDEN'
);


--
-- Name: notification_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.notification_type AS ENUM (
    'THREE_AWAY',
    'CALLED',
    'SESSION_DELAYED',
    'SESSION_CANCELLED',
    'CONSULTATION_STARTED'
);


--
-- Name: payment_method; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_method AS ENUM (
    'CASH',
    'CARD'
);


--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_status AS ENUM (
    'PENDING',
    'PAID'
);


--
-- Name: session_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.session_status AS ENUM (
    'SCHEDULED',
    'OPEN',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
);


--
-- Name: session_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.session_type AS ENUM (
    'PHYSICAL',
    'ONLINE'
);


--
-- Name: prevent_audit_log_mutation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prevent_audit_log_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs are append-only';
END;
$$;


--
-- Name: prevent_history_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prevent_history_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'historical records cannot be deleted';
END;
$$;


--
-- Name: protect_appointment_allocation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.protect_appointment_allocation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: protect_session_counters(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.protect_session_counters() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


--
-- Name: validate_appointment_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_appointment_write() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: appointments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointments (
    id bigint NOT NULL,
    session_id bigint NOT NULL,
    patient_id bigint NOT NULL,
    appointment_number smallint NOT NULL,
    booking_reference uuid NOT NULL,
    reason_for_visit_enc bytea NOT NULL,
    status public.appointment_status DEFAULT 'BOOKED'::public.appointment_status NOT NULL,
    payment_status public.payment_status DEFAULT 'PENDING'::public.payment_status NOT NULL,
    payment_method public.payment_method,
    checked_in_at timestamp with time zone,
    booked_by bigint,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cancelled_at timestamp with time zone,
    CONSTRAINT appointments_appointment_number_check CHECK (((appointment_number >= 1) AND (appointment_number <= 60))),
    CONSTRAINT appointments_cancel_timestamp CHECK ((((status = 'CANCELLED'::public.appointment_status) AND (cancelled_at IS NOT NULL)) OR ((status <> 'CANCELLED'::public.appointment_status) AND (cancelled_at IS NULL)))),
    CONSTRAINT appointments_payment_method_required CHECK ((((payment_status = 'PENDING'::public.payment_status) AND (payment_method IS NULL)) OR ((payment_status = 'PAID'::public.payment_status) AND (payment_method IS NOT NULL))))
);


--
-- Name: appointments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.appointments ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.appointments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id bigint NOT NULL,
    actor_id bigint,
    action character varying(80) NOT NULL,
    target_type character varying(60),
    target_id character varying(80),
    ip_address inet,
    occurred_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT audit_details_object CHECK ((jsonb_typeof(details) = 'object'::text))
);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.audit_logs ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_messages (
    id bigint NOT NULL,
    consultation_id bigint NOT NULL,
    sender_user_id bigint NOT NULL,
    message_enc bytea NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: chat_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chat_messages ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chat_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: consultations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consultations (
    id bigint NOT NULL,
    appointment_id bigint NOT NULL,
    doctor_id bigint NOT NULL,
    started_at timestamp with time zone,
    ended_at timestamp with time zone,
    diagnosis_enc bytea,
    advice_enc bytea,
    prescription_enc bytea,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT consultations_time_order CHECK (((ended_at IS NULL) OR ((started_at IS NOT NULL) AND (ended_at >= started_at))))
);


--
-- Name: consultations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.consultations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.consultations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: doctors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctors (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    specialisation_id bigint NOT NULL,
    slmc_registration_no character varying(30) NOT NULL,
    name_search_tokens bytea[] DEFAULT '{}'::bytea[] NOT NULL,
    qualifications text NOT NULL,
    default_fee_lkr numeric(10,2) DEFAULT 0 NOT NULL,
    bio text,
    is_public boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT doctors_default_fee_lkr_check CHECK ((default_fee_lkr >= (0)::numeric)),
    CONSTRAINT doctors_qualifications_not_blank CHECK ((length(TRIM(BOTH FROM qualifications)) > 0))
);


--
-- Name: doctors_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.doctors ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.doctors_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback (
    id bigint NOT NULL,
    appointment_id bigint NOT NULL,
    patient_id bigint NOT NULL,
    doctor_id bigint NOT NULL,
    rating smallint NOT NULL,
    comment_enc bytea,
    status public.feedback_status DEFAULT 'PENDING'::public.feedback_status NOT NULL,
    moderated_by bigint,
    moderated_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT feedback_moderation_fields CHECK ((((status = 'PENDING'::public.feedback_status) AND (moderated_by IS NULL) AND (moderated_at IS NULL)) OR ((status <> 'PENDING'::public.feedback_status) AND (moderated_by IS NOT NULL) AND (moderated_at IS NOT NULL)))),
    CONSTRAINT feedback_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.feedback ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.feedback_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: notices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notices (
    id bigint NOT NULL,
    title character varying(160) NOT NULL,
    body text NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    published_at timestamp with time zone,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    created_by bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT notices_publish_timestamp CHECK (((NOT is_published) OR (published_at IS NOT NULL))),
    CONSTRAINT notices_time_order CHECK (((ends_at IS NULL) OR (starts_at IS NULL) OR (ends_at > starts_at)))
);


--
-- Name: notices_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.notices ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.notices_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    type public.notification_type NOT NULL,
    session_id bigint,
    appointment_id bigint,
    message character varying(300) NOT NULL,
    read_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT notifications_have_subject CHECK (((session_id IS NOT NULL) OR (appointment_id IS NOT NULL)))
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.notifications ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: patients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patients (
    user_id bigint NOT NULL,
    gender character varying(20) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT patients_gender_check CHECK (((gender)::text = ANY ((ARRAY['FEMALE'::character varying, 'MALE'::character varying, 'OTHER'::character varying, 'PREFER_NOT_TO_SAY'::character varying])::text[])))
);


--
-- Name: rooms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rooms (
    id bigint NOT NULL,
    name character varying(80) NOT NULL,
    location character varying(160),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: rooms_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.rooms ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.rooms_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id bigint NOT NULL,
    doctor_id bigint NOT NULL,
    room_id bigint,
    session_type public.session_type NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone NOT NULL,
    max_patients smallint NOT NULL,
    minutes_per_patient smallint NOT NULL,
    fee_lkr numeric(10,2) NOT NULL,
    delay_minutes integer DEFAULT 0 NOT NULL,
    status public.session_status DEFAULT 'SCHEDULED'::public.session_status NOT NULL,
    last_appointment_number smallint DEFAULT 0 NOT NULL,
    now_serving_number smallint DEFAULT 0 NOT NULL,
    created_by bigint,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT sessions_delay_minutes_check CHECK ((delay_minutes >= 0)),
    CONSTRAINT sessions_fee_lkr_check CHECK ((fee_lkr >= (0)::numeric)),
    CONSTRAINT sessions_max_patients_check CHECK (((max_patients >= 1) AND (max_patients <= 60))),
    CONSTRAINT sessions_minutes_per_patient_check CHECK (((minutes_per_patient >= 5) AND (minutes_per_patient <= 30))),
    CONSTRAINT sessions_number_counters CHECK ((((last_appointment_number >= 0) AND (last_appointment_number <= max_patients)) AND ((now_serving_number >= 0) AND (now_serving_number <= max_patients)) AND (now_serving_number <= last_appointment_number))),
    CONSTRAINT sessions_room_by_type CHECK ((((session_type = 'PHYSICAL'::public.session_type) AND (room_id IS NOT NULL)) OR ((session_type = 'ONLINE'::public.session_type) AND (room_id IS NULL)))),
    CONSTRAINT sessions_time_order CHECK ((ends_at > starts_at))
);


--
-- Name: sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.sessions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: specialisations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.specialisations (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: specialisations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.specialisations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.specialisations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    role public.account_role NOT NULL,
    full_name_enc bytea NOT NULL,
    email_enc bytea NOT NULL,
    email_hmac bytea NOT NULL,
    nic_enc bytea,
    nic_hmac bytea,
    date_of_birth_enc bytea,
    phone_enc bytea,
    address_enc bytea,
    password_hash character varying(100) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    must_change_password boolean DEFAULT false NOT NULL,
    failed_login_count smallint DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    last_login_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT users_failed_login_count_check CHECK (((failed_login_count >= 0) AND (failed_login_count <= 5))),
    CONSTRAINT users_password_hash_bcrypt CHECK (((password_hash)::text ~~ '$2%'::text)),
    CONSTRAINT users_staff_or_customer_nic CHECK ((((role = 'CUSTOMER'::public.account_role) AND (nic_enc IS NOT NULL) AND (nic_hmac IS NOT NULL) AND (date_of_birth_enc IS NOT NULL) AND (phone_enc IS NOT NULL) AND (address_enc IS NOT NULL)) OR ((role <> 'CUSTOMER'::public.account_role) AND (nic_enc IS NULL) AND (nic_hmac IS NULL) AND (date_of_birth_enc IS NULL) AND (phone_enc IS NULL) AND (address_enc IS NULL))))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.users ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: appointments appointments_booking_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_booking_reference_key UNIQUE (booking_reference);


--
-- Name: appointments appointments_number_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_number_unique UNIQUE (session_id, appointment_number);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (id);


--
-- Name: consultations consultations_appointment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_appointment_id_key UNIQUE (appointment_id);


--
-- Name: consultations consultations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_slmc_registration_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_slmc_registration_no_key UNIQUE (slmc_registration_no);


--
-- Name: doctors doctors_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_key UNIQUE (user_id);


--
-- Name: feedback feedback_appointment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_appointment_id_key UNIQUE (appointment_id);


--
-- Name: feedback feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);


--
-- Name: notices notices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notices
    ADD CONSTRAINT notices_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (user_id);


--
-- Name: rooms rooms_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_name_key UNIQUE (name);


--
-- Name: rooms rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_doctor_no_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_doctor_no_overlap EXCLUDE USING gist (doctor_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status <> 'CANCELLED'::public.session_status));


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_room_no_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_room_no_overlap EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE (((room_id IS NOT NULL) AND (status <> 'CANCELLED'::public.session_status)));


--
-- Name: specialisations specialisations_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialisations
    ADD CONSTRAINT specialisations_name_key UNIQUE (name);


--
-- Name: specialisations specialisations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialisations
    ADD CONSTRAINT specialisations_pkey PRIMARY KEY (id);


--
-- Name: users users_email_hmac_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_hmac_key UNIQUE (email_hmac);


--
-- Name: users users_nic_hmac_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_nic_hmac_key UNIQUE (nic_hmac);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: appointments_one_active_per_patient_session; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX appointments_one_active_per_patient_session ON public.appointments USING btree (session_id, patient_id) WHERE (status = ANY (ARRAY['BOOKED'::public.appointment_status, 'ARRIVED'::public.appointment_status, 'IN_CONSULTATION'::public.appointment_status]));


--
-- Name: appointments_patient_history_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_patient_history_idx ON public.appointments USING btree (patient_id, created_at DESC);


--
-- Name: appointments_session_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_session_status_idx ON public.appointments USING btree (session_id, status, appointment_number);


--
-- Name: audit_logs_time_action_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_logs_time_action_idx ON public.audit_logs USING btree (occurred_at DESC, action);


--
-- Name: chat_messages_consultation_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX chat_messages_consultation_time_idx ON public.chat_messages USING btree (consultation_id, created_at);


--
-- Name: doctors_name_search_tokens_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX doctors_name_search_tokens_idx ON public.doctors USING gin (name_search_tokens);


--
-- Name: feedback_doctor_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX feedback_doctor_status_idx ON public.feedback USING btree (doctor_id, status, created_at DESC);


--
-- Name: notifications_unread_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_unread_idx ON public.notifications USING btree (user_id, created_at DESC) WHERE (read_at IS NULL);


--
-- Name: sessions_doctor_schedule_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_doctor_schedule_idx ON public.sessions USING btree (doctor_id, starts_at DESC);


--
-- Name: sessions_search_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_search_idx ON public.sessions USING btree (starts_at, session_type, status);


--
-- Name: appointments appointments_allocation_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER appointments_allocation_immutable BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.protect_appointment_allocation();


--
-- Name: appointments appointments_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER appointments_no_delete BEFORE DELETE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.prevent_history_delete();


--
-- Name: appointments appointments_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER appointments_touch_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: appointments appointments_validate_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER appointments_validate_write BEFORE INSERT OR UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.validate_appointment_write();


--
-- Name: audit_logs audit_logs_no_update_or_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_logs_no_update_or_delete BEFORE DELETE OR UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();


--
-- Name: chat_messages chat_messages_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER chat_messages_no_delete BEFORE DELETE ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.prevent_history_delete();


--
-- Name: consultations consultations_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER consultations_no_delete BEFORE DELETE ON public.consultations FOR EACH ROW EXECUTE FUNCTION public.prevent_history_delete();


--
-- Name: consultations consultations_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER consultations_touch_updated_at BEFORE UPDATE ON public.consultations FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: notices notices_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notices_touch_updated_at BEFORE UPDATE ON public.notices FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: sessions sessions_counters_monotonic; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sessions_counters_monotonic BEFORE UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.protect_session_counters();


--
-- Name: sessions sessions_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sessions_no_delete BEFORE DELETE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.prevent_history_delete();


--
-- Name: sessions sessions_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sessions_touch_updated_at BEFORE UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: users users_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER users_touch_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: appointments appointments_booked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_booked_by_fkey FOREIGN KEY (booked_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(user_id) ON DELETE RESTRICT;


--
-- Name: appointments appointments_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(id) ON DELETE RESTRICT;


--
-- Name: audit_logs audit_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: chat_messages chat_messages_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE RESTRICT;


--
-- Name: chat_messages chat_messages_sender_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_sender_user_id_fkey FOREIGN KEY (sender_user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: consultations consultations_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE RESTRICT;


--
-- Name: consultations consultations_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE RESTRICT;


--
-- Name: doctors doctors_specialisation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_specialisation_id_fkey FOREIGN KEY (specialisation_id) REFERENCES public.specialisations(id) ON DELETE RESTRICT;


--
-- Name: doctors doctors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: feedback feedback_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE RESTRICT;


--
-- Name: feedback feedback_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE RESTRICT;


--
-- Name: feedback feedback_moderated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_moderated_by_fkey FOREIGN KEY (moderated_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: feedback feedback_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(user_id) ON DELETE RESTRICT;


--
-- Name: notices notices_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notices
    ADD CONSTRAINT notices_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: notifications notifications_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE RESTRICT;


--
-- Name: notifications notifications_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(id) ON DELETE RESTRICT;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: patients patients_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: sessions sessions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: sessions sessions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE RESTRICT;


--
-- Name: sessions sessions_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--


