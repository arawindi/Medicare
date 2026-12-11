// Reception for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate). The API must never return reason for visit or medical data to a manager.
//   GET  /api/manager/reception/appointments?q=      -> today's appointments:
//        [{ id, reference, sessionId, number, patientName, status, paymentStatus, paymentMethod,
//           doctorName, startTime, endTime, type, roomName, estimatedTime }]
//   POST /api/manager/reception/appointments/{id}/check-in
//   POST /api/manager/reception/appointments/{id}/payment   { status, method }
//   GET  /api/manager/reception/walk-in-sessions     -> [{ id, doctorName, startTime, endTime, roomName, numbersLeft }]
//   POST /api/manager/reception/walk-in              { sessionId, fullName, phone, nic }
//        -> { reference, number, estimatedTime, doctorName, roomName, startTime, patientName }
// Errors: 409 with { fieldErrors: { nic: "...", sessionId: "..." } } for BR-03 and BR-04.
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerReception";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function listTodayAppointments(q = "") {
  if (!USE_MOCK) return api(`/manager/reception/appointments?q=${encodeURIComponent(q)}`);
  return mock.mockListToday({ q });
}

export async function checkInAppointment(id) {
  if (!USE_MOCK) return api(`/manager/reception/appointments/${id}/check-in`, { method: "POST" });
  return mock.mockCheckIn(id);
}

export async function recordPayment(id, payment) {
  if (!USE_MOCK) return api(`/manager/reception/appointments/${id}/payment`, { method: "POST", body: payment });
  return mock.mockRecordPayment(id, payment);
}

export async function listWalkInSessions() {
  if (!USE_MOCK) return api("/manager/reception/walk-in-sessions");
  return mock.mockWalkInOptions();
}

export async function bookWalkIn(values) {
  if (!USE_MOCK) return api("/manager/reception/walk-in", { method: "POST", body: values });
  return mock.mockWalkIn(values);
}