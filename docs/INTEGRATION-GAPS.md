# MediChannel integration status — Member 5 backend archive

This list distinguishes endpoints implemented in the supplied Member 5 Spring Boot source from endpoints that belong to other team responsibilities. These other endpoints must be merged from the responsible members before the complete assignment can be considered integrated.

## Present in this backend

| Area | API paths | Status / notes |
|---|---|---|
| Health | `GET /api/health` | Implemented |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/change-password` | Registration/login and password update present in this source; confirm with Member 4's complete security implementation |
| Public catalogue | `GET /api/specialisations`, `/api/doctors`, `/api/doctors/{id}`, `/api/sessions/{id}`, `/api/notices` | Implemented |
| Patient booking | `POST /api/appointments`, `GET /api/appointments/mine`, `POST /api/appointments/{id}/cancel` | Implemented |
| Manager catalogue | `/api/manager/specialisations`, `/api/manager/rooms`, `/api/manager/doctors` | Implemented; doctor login account is created separately by ADMIN |
| Manager sessions | `/api/manager/sessions` and `{id}/delay`, `{id}/cancel` | Implemented |
| Doctor sessions | `/api/doctor/sessions`, `{id}/start`, `{id}/end`, `{id}/call-next` | Implemented |
| Doctor appointment actions | `/api/doctor/appointments/{id}/complete`, `{id}/no-show` | Implemented |
| Reception | `/api/manager/reception/appointments`, check-in, payment, `/walk-in-sessions`, `/walk-in` | Implemented for existing registered customers |
| Realtime | `POST /api/ws-ticket`, STOMP `/ws`, `/app/consultations/{id}/send|typing` | Ticket authentication, private consultation checks and queue/chat notifications present |
| Patient notifications | `/api/notifications`, `/unread-count`, `/read-all` | Implemented |

## Still required from other members / full group merge

| Required frontend dependency | Expected API | Assignment owner indicated by work plan |
|---|---|---|
| Patient profile read/update | `GET/PUT /api/patients/me` | Member 4 / auth and accounts integration |
| Consultation summary for completed appointment | `GET /api/appointments/{id}/summary` | Member 4 / consultation privacy and data integration |
| Patient feedback submission | `POST /api/appointments/{id}/feedback` | Member 3 / feedback management and Member 4 / API integration |
| Manager feedback moderation | `GET /api/manager/feedback`, status update, delete | Member 3 |
| Manager notices management | Create/edit/publish/hide/delete notices | Member 3 |
| Reports / dashboard | `GET /api/manager/dashboard` or agreed report endpoints | Member 1 |
| Admin users and audit screens | `/api/admin/users`, `/api/admin/audit`, `/api/admin/dashboard` | Member 4 and Member 1 |
| Complete permission / ownership / account lock tests | Postman/browser tests and evidence | All members, especially Member 4 |

Do not configure the frontend for a live deployment until the missing endpoints are merged or the corresponding frontend pages are deliberately hidden. Mock data is disabled automatically in production by the current service guards.

## Important integration rules

- The frontend's `api()` helper sends requests through the Next.js proxy. The proxy forwards the HTTP-only `mc_token` cookie as an Authorization bearer token to the Spring Boot API. Do not expose the token to browser JavaScript.
- WebSocket ticket flow: frontend `POST /api/proxy/ws-ticket` is forwarded to backend `POST /api/ws-ticket`; the backend issues a one-use ticket with a 30-second lifetime. The browser connects to `/ws?ticket=...`.
- Queue topics are `/topic/sessions/{sessionId}/queue` and `/topic/sessions/{sessionId}/availability`. Consultation topic is `/topic/consultations/{appointmentId}`.
- Database `BYTEA` columns hold AES-GCM `nonce || ciphertext || 128-bit tag` and raw 32-byte HMAC digests. UUID booking references must remain UUIDs from Java through PostgreSQL and API serialization.
- Appointment numbers are allocated by incrementing `sessions.last_appointment_number` while holding a row lock. Never decrement this counter or reuse a cancelled number.
- Managers and admins must not receive reasons for visit, diagnosis, advice, prescription, or chat content in REST responses or WebSocket events.
