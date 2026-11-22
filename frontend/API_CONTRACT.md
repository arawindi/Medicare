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
- numbersLeft is calculated by the backend (maxPatients minus active appointments)

Errors: `{ message, errors: { field: "message" } }`
