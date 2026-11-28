# Real-time contract (frontend proposal, backend team may change it)

STOMP over WebSocket, endpoint `/ws`.

**Auth.** The login token lives in an HTTP-only cookie, so browser JavaScript cannot read it.
The frontend first calls `POST /api/ws-ticket` (normal Bearer token) and gets `{ ticket }`
(valid 30 seconds, one use). It then connects to `/ws?ticket=<ticket>`. Public topics
(queue, availability) may also accept guests without a ticket.

## Server to client

| Topic | Message | When | Item |
| --- | --- | --- | --- |
| `/topic/sessions/{sessionId}/queue` | `{ nowServing }` | doctor presses Call next, Completed or No-show | RT-01 |
| `/topic/sessions/{sessionId}/availability` | `{ numbersLeft }` | every booking and cancellation | RT-02 |
| `/user/queue/notifications` | `{ id, type, message, createdAt }` | only to the affected patient | RT-04 |
| `/topic/consultations/{appointmentId}` | `{ type: MESSAGE / TYPING / STARTED / ENDED, ... }` | only the patient and the doctor may subscribe | RT-03 |

MESSAGE: `{ id, senderId, senderRole, text, sentAt }`

## Client to server

- `/app/consultations/{appointmentId}/send` body `{ text }` (at most 1000 characters)
- `/app/consultations/{appointmentId}/typing` body `{}`

## REST the frontend also needs

- `POST /api/ws-ticket` -> `{ ticket }`
- `GET /api/sessions/{id}` must include `numbersLeft` and `nowServing`. The frontend calls it after a reconnect to reload the latest values.

## Frontend behaviour

Reconnects automatically (1 s, 2 s, 4 s ... up to 30 s) with a fresh ticket each time, subscribes again,
and reloads the latest numbers over REST so no update is lost.
