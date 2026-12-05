-- Fictional demo/test data only. Cipher bytes and HMACs are deliberately fake,
-- non-decryptable fixtures; use an application seeder for end-to-end encryption.
-- Shared password fixture is the standard bcrypt hash for the local-only string
-- documented in database/README.md. Never use these accounts in production.

BEGIN;

INSERT INTO users (
    id, role, full_name_enc, email_enc, email_hmac, nic_enc, nic_hmac,
    date_of_birth_enc, phone_enc, address_enc, password_hash,
    must_change_password
) OVERRIDING SYSTEM VALUE VALUES
    (1, 'ADMIN',   decode('a101', 'hex'), decode('a102', 'hex'), decode(repeat('01',32), 'hex'), NULL, NULL, NULL, NULL, NULL, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', TRUE),
    (2, 'MANAGER', decode('a201', 'hex'), decode('a202', 'hex'), decode(repeat('02',32), 'hex'), NULL, NULL, NULL, NULL, NULL, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', TRUE),
    (3, 'DOCTOR',  decode('a301', 'hex'), decode('a302', 'hex'), decode(repeat('03',32), 'hex'), NULL, NULL, NULL, NULL, NULL, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', TRUE),
    (4, 'DOCTOR',  decode('a401', 'hex'), decode('a402', 'hex'), decode(repeat('04',32), 'hex'), NULL, NULL, NULL, NULL, NULL, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', TRUE),
    (10, 'CUSTOMER', decode('b001', 'hex'), decode('b002', 'hex'), decode(repeat('10',32), 'hex'), decode('b003', 'hex'), decode(repeat('20',32), 'hex'), decode('b004', 'hex'), decode('b005', 'hex'), decode('b006', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE),
    (11, 'CUSTOMER', decode('b101', 'hex'), decode('b102', 'hex'), decode(repeat('11',32), 'hex'), decode('b103', 'hex'), decode(repeat('21',32), 'hex'), decode('b104', 'hex'), decode('b105', 'hex'), decode('b106', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE),
    (12, 'CUSTOMER', decode('b201', 'hex'), decode('b202', 'hex'), decode(repeat('12',32), 'hex'), decode('b203', 'hex'), decode(repeat('22',32), 'hex'), decode('b204', 'hex'), decode('b205', 'hex'), decode('b206', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE),
    (13, 'CUSTOMER', decode('b301', 'hex'), decode('b302', 'hex'), decode(repeat('13',32), 'hex'), decode('b303', 'hex'), decode(repeat('23',32), 'hex'), decode('b304', 'hex'), decode('b305', 'hex'), decode('b306', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE),
    (14, 'CUSTOMER', decode('b401', 'hex'), decode('b402', 'hex'), decode(repeat('14',32), 'hex'), decode('b403', 'hex'), decode(repeat('24',32), 'hex'), decode('b404', 'hex'), decode('b405', 'hex'), decode('b406', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE),
    (15, 'CUSTOMER', decode('b501', 'hex'), decode('b502', 'hex'), decode(repeat('15',32), 'hex'), decode('b503', 'hex'), decode(repeat('25',32), 'hex'), decode('b504', 'hex'), decode('b505', 'hex'), decode('b506', 'hex'), '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', FALSE);

INSERT INTO patients (user_id, gender) VALUES
    (10, 'FEMALE'), (11, 'MALE'), (12, 'OTHER'),
    (13, 'FEMALE'), (14, 'MALE'), (15, 'PREFER_NOT_TO_SAY');

INSERT INTO specialisations (id, name, description, is_active)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'General Medicine', 'Fictional demo specialisation', TRUE),
    (2, 'Cardiology', 'Fictional demo specialisation', TRUE);

INSERT INTO doctors (
    id, user_id, specialisation_id, slmc_registration_no,
    qualifications, bio, is_public
) OVERRIDING SYSTEM VALUE VALUES
    (1, 3, 1, 'DEMO-SLMC-001', 'MBBS (fictional demo profile)', 'Demo-only public profile.', TRUE),
    (2, 4, 2, 'DEMO-SLMC-002', 'MBBS, MD (fictional demo profile)', 'Demo-only public profile.', TRUE);

INSERT INTO rooms (id, name, location) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Demo Room 1', 'Lanka Care Hospital - demo floor');

INSERT INTO sessions (
    id, doctor_id, room_id, session_type, starts_at, ends_at, max_patients,
    minutes_per_patient, fee_lkr, delay_minutes, status,
    last_appointment_number, now_serving_number, created_by
) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 1, 'PHYSICAL', '2026-11-20 09:00:00+05:30', '2026-11-20 12:00:00+05:30', 5, 10, 2500.00, 0, 'COMPLETED', 3, 3, 2),
    (2, 1, 1, 'PHYSICAL', '2026-12-10 09:00:00+05:30', '2026-12-10 12:00:00+05:30', 8, 10, 2500.00, 15, 'OPEN', 2, 0, 2),
    (3, 2, NULL, 'ONLINE', '2026-12-10 14:00:00+05:30', '2026-12-10 16:00:00+05:30', 8, 15, 3500.00, 0, 'IN_PROGRESS', 1, 1, 2);

INSERT INTO appointments (
    id, session_id, patient_id, appointment_number, booking_reference,
    reason_for_visit_enc, status, payment_status, payment_method,
    checked_in_at, booked_by, created_at, cancelled_at
) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 10, 1, '10000000-0000-4000-8000-000000000001', decode('c001', 'hex'), 'COMPLETED', 'PAID', 'CASH', '2026-11-20 08:40:00+05:30', 10, '2026-11-19 10:00:00+05:30', NULL),
    (2, 1, 11, 2, '10000000-0000-4000-8000-000000000002', decode('c002', 'hex'), 'NO_SHOW', 'PENDING', NULL, NULL, 11, '2026-11-19 10:05:00+05:30', NULL),
    (3, 1, 12, 3, '10000000-0000-4000-8000-000000000003', decode('c003', 'hex'), 'CANCELLED', 'PENDING', NULL, NULL, 12, '2026-11-19 10:10:00+05:30', '2026-11-19 11:00:00+05:30'),
    (4, 2, 13, 1, '10000000-0000-4000-8000-000000000004', decode('c004', 'hex'), 'BOOKED', 'PENDING', NULL, NULL, 13, '2026-12-01 10:00:00+05:30', NULL),
    (5, 2, 14, 2, '10000000-0000-4000-8000-000000000005', decode('c005', 'hex'), 'ARRIVED', 'PAID', 'CARD', '2026-12-10 08:45:00+05:30', 14, '2026-12-01 10:05:00+05:30', NULL),
    (6, 3, 15, 1, '10000000-0000-4000-8000-000000000006', decode('c006', 'hex'), 'IN_CONSULTATION', 'PAID', 'CARD', NULL, 15, '2026-12-01 10:10:00+05:30', NULL);

INSERT INTO consultations (
    id, appointment_id, doctor_id, started_at, ended_at,
    diagnosis_enc, advice_enc, prescription_enc
) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 1, '2026-11-20 09:00:00+05:30', '2026-11-20 09:10:00+05:30', decode('d001', 'hex'), decode('d002', 'hex'), decode('d003', 'hex')),
    (2, 6, 2, '2026-12-10 14:00:00+05:30', NULL, NULL, NULL, NULL);

INSERT INTO chat_messages (id, consultation_id, sender_user_id, message_enc, created_at)
OVERRIDING SYSTEM VALUE VALUES
    (1, 2, 4, decode('e001', 'hex'), '2026-12-10 14:01:00+05:30'),
    (2, 2, 15, decode('e002', 'hex'), '2026-12-10 14:02:00+05:30');

INSERT INTO notifications (
    id, user_id, type, session_id, appointment_id, message, created_at
) OVERRIDING SYSTEM VALUE VALUES
    (1, 13, 'SESSION_DELAYED', 2, NULL, 'Your demo session has been delayed by 15 minutes.', '2026-12-10 08:30:00+05:30'),
    (2, 15, 'CONSULTATION_STARTED', 3, 6, 'Your online demo consultation has started.', '2026-12-10 14:00:00+05:30');

INSERT INTO feedback (
    id, appointment_id, patient_id, doctor_id, rating, comment_enc,
    status, moderated_by, moderated_at
) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 10, 1, 5, decode('f001', 'hex'), 'APPROVED', 2, '2026-11-21 10:00:00+05:30');

INSERT INTO notices (
    id, title, body, is_published, published_at, starts_at, ends_at, created_by
) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Demo notice', 'Fictional notice for local development only.', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '30 days', 2);

INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, ip_address, details)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'LOGIN_SUCCEEDED', 'USER', '1', '192.0.2.10', '{"source":"fictional-seed"}'::jsonb),
    (2, 2, 'CONSULTATION_RECORD_OPENED', 'CONSULTATION', '1', '192.0.2.11', '{"source":"fictional-seed"}'::jsonb);

-- Keep identity sequences above explicitly inserted fixture IDs.
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('specialisations', 'id'), (SELECT MAX(id) FROM specialisations));
SELECT setval(pg_get_serial_sequence('doctors', 'id'), (SELECT MAX(id) FROM doctors));
SELECT setval(pg_get_serial_sequence('rooms', 'id'), (SELECT MAX(id) FROM rooms));
SELECT setval(pg_get_serial_sequence('sessions', 'id'), (SELECT MAX(id) FROM sessions));
SELECT setval(pg_get_serial_sequence('appointments', 'id'), (SELECT MAX(id) FROM appointments));
SELECT setval(pg_get_serial_sequence('consultations', 'id'), (SELECT MAX(id) FROM consultations));
SELECT setval(pg_get_serial_sequence('chat_messages', 'id'), (SELECT MAX(id) FROM chat_messages));
SELECT setval(pg_get_serial_sequence('notifications', 'id'), (SELECT MAX(id) FROM notifications));
SELECT setval(pg_get_serial_sequence('feedback', 'id'), (SELECT MAX(id) FROM feedback));
SELECT setval(pg_get_serial_sequence('notices', 'id'), (SELECT MAX(id) FROM notices));
SELECT setval(pg_get_serial_sequence('audit_logs', 'id'), (SELECT MAX(id) FROM audit_logs));

COMMIT;