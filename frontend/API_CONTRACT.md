# Public API the frontend expects (draft, backend team may change it)

All are GET and need no login. Dates are "YYYY-MM-DD", times "HH:mm" (Asia/Colombo).
When the backend is ready, set `USE_MOCK=false` in `.env.local`. If a field name changes,
update `src/lib/services/catalogue.js` only.

| Endpoint | Returns |
| --- | --- |
| `GET /api/specialisations` | `[{ id, name }]` |
| `GET /api/doctors?name=&specialisation=&date=&type=` | `[doctor + sessions[]]` (only sessions that match date/type) |
| `GET /api/doctors/{id}` | `doctor + sessions[]`, or 404 |
| `GET /api/sessions/{id}` | `session + doctor`, or 404 |

doctor: `{ id, fullName, specialisation, qualifications, slmcNumber, fee, bio }`

session: `{ id, doctorId, date, startTime, endTime, type, room, maxPatients, minutesPerPatient, fee, status, numbersLeft }`
- type: PHYSICAL or ONLINE (room is null for ONLINE)
- status: SCHEDULED, OPEN, IN_PROGRESS, COMPLETED, CANCELLED
<<<<<<< Updated upstream
- numbersLeft is calculated by the backend (maxPatients minus active appointments)
=======
- `numbersLeft` is calculated as `maxPatients - lastAppointmentNumber`. Appointment numbers are never reused, including after cancellation, so this is remaining unallocated numbers rather than active appointments.
>>>>>>> Stashed changes

Errors: `{ message, errors: { field: "message" } }`

## Booking (CUSTOMER only, needs the login token)

`POST /api/appointments` body: `{ sessionId, reason }` (reason 5 to 500 characters)

- 201: `{ id, bookingReference, appointmentNumber, estimatedTime ("HH:mm"), room (null for ONLINE), status, paymentStatus }`
- 400 validation error, 404 session not found
- 409 with a clear `message` for each rule: session full or number taken (BR-03), already has an active appointment in this session (BR-04), booking closed (BR-05)
- The number must never be used twice, even when two patients book the last number at the same moment.

## My appointments (CUSTOMER only; the server returns only the logged-in patient's own)

`GET /api/appointments/mine` ->
`[{ id, bookingReference, appointmentNumber, estimatedTime ("HH:mm"), status, paymentStatus, session: { id, date, startTime, endTime, type, room, status, nowServing, doctor: { id, fullName, specialisation } } }]`

- appointment status: BOOKED, ARRIVED, IN_CONSULTATION, COMPLETED, NO_SHOW, CANCELLED
- paymentStatus: PENDING or PAID
- session.nowServing: the number being served now (null before the session starts); later also pushed live over WebSocket (RT-01)

`POST /api/appointments/{id}/cancel` -> 204. 404 if it is not the caller's appointment.
409 with a clear `message` if it is paid, or less than 3 hours before the session (BR-07). The appointment is kept with status CANCELLED, never deleted.

## Consultation summary and feedback (CUSTOMER only, own COMPLETED appointments)

`GET /api/appointments/{id}/summary` ->
`{ appointment: { id, bookingReference, status, session: { date, startTime, type, doctor: { fullName, specialisation } } },
   consultation: { diagnosis, advice, prescription: [{ medicine, dosage, frequency, duration }] },
   feedback: null | { rating, comment } }`
- 404 if it is not the caller's appointment or it is not COMPLETED
- Decrypt diagnosis, advice and prescription here. Every opening of a consultation record goes to the audit log (user, action, time, IP, no medical data).

`POST /api/appointments/{id}/feedback` body `{ rating (1 to 5), comment (optional, max 500) }` -> 201 `{ rating, comment }`
- 409 with a clear `message` if feedback already exists for that appointment (one feedback only) or it is not COMPLETED

## Notices (public)

`GET /api/notices` -> `[{ id, title, body, publishedAt }]` (only published notices, newest first)

## Notifications (CUSTOMER only, only the caller's own; RT-04 also pushes them live over WebSocket)

- `GET /api/notifications` -> `[{ id, type, message, createdAt, read }]`
<<<<<<< Updated upstream
  type: CALLED, THREE_AWAY, DELAYED, CANCELLED, CONSULTATION_STARTED
=======
  type: CALLED, THREE_AWAY, DELAYED, CANCELLED, CONSULTATION_STARTED (database enum values `SESSION_DELAYED` and `SESSION_CANCELLED` are translated for the frontend)
>>>>>>> Stashed changes
- `GET /api/notifications/unread-count` -> `{ count }`
- `POST /api/notifications/read-all` -> 204

## Patient profile and password (CUSTOMER only)

- `GET /api/patients/me` -> `{ fullName, nic, dateOfBirth, gender, phone, email, address }`
- `PUT /api/patients/me` body `{ fullName, phone, email, address }` -> 200 with the saved profile. NIC, date of birth and gender cannot be changed. 400 with `errors`, 409 if the email is already used (BR-10).
- `POST /api/auth/change-password` body `{ currentPassword, newPassword }` -> 204. 400 with `errors: { currentPassword: "..." }` when the current password is wrong, or the new one breaks the password rule (BR-10). The same endpoint serves staff, whose temporary password must be changed on first login.
<<<<<<< Updated upstream
=======


## Member 5 manager/doctor APIs implemented in the backend archive

- `GET /api/manager/doctors/unlinked-accounts` returns ADMIN-created DOCTOR login accounts that do not yet have doctor profiles.
- `POST /api/manager/doctors` requires `userId` in addition to the doctor profile fields; an ADMIN must create the login account first. `PUT /api/manager/doctors/{id}` updates the profile and may omit `userId`.
- `GET/POST/PUT /api/manager/specialisations` and `/api/manager/rooms` provide manager catalogue maintenance.
- `GET /api/manager/reception/walk-in-sessions` returns today's eligible physical sessions. `POST /api/manager/reception/walk-in` accepts `{ sessionId, fullName, phone, nic }` and is limited to an already registered CUSTOMER whose submitted details match the encrypted account. Reception never receives or supplies the patient's medical reason; the backend stores a generic encrypted walk-in placeholder to satisfy the non-null field.
>>>>>>> Stashed changes
