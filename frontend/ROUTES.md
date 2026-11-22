# MediChannel frontend: route map

| Area | Path | Page | Needs |
| --- | --- | --- | --- |
| Public | / | Home, search doctors and sessions | RT-02 live numbers left |
| Public | /doctors, /doctors/[id] | Doctor list and profile | cached list |
| Public | /sessions/[id] | Session details | RT-02 |
| Public | /notices | Hospital notices | |
| Public | /register, /login | Register, log in | BR-10 validation |
| Patient | /patient/dashboard | Overview | |
| Patient | /patient/book/[sessionId] | Book | BR-03/04/05 errors |
| Patient | /patient/appointments | My appointments, live queue, cancel | RT-01, BR-07 |
| Patient | /patient/consultation/[id] | Online chat room | RT-03 |
| Patient | /patient/summary/[id] | Summary, prescription, feedback | |
| Patient | /patient/notifications, /patient/profile | | RT-04 |
| Doctor | /doctor/dashboard | Own sessions | |
| Doctor | /doctor/sessions/[id] | Patient list, call next, complete, no-show | RT-01 |
| Doctor | /doctor/consultation/[id] | Chat, notes, prescription | RT-03 |
| Manager | /manager/dashboard | Live sessions, reports | |
| Manager | /manager/specialisations, /rooms, /doctors, /sessions | Management | BR-01/02 |
| Manager | /manager/reception | Check-in, payments, walk-in booking | |
| Manager | /manager/notices, /feedback | | |
| Admin | /admin/dashboard | System overview | |
| Admin | /admin/users | Create, activate, reset password | |
| Admin | /admin/audit | Audit log (read only) | |

Assumed API contract (confirm with the backend teammate):
- POST /api/auth/login -> { token, role } (JWT claims: sub, role, exp); 401 wrong login, 423 locked
- Errors: { message, errors: { field: "message" } }
