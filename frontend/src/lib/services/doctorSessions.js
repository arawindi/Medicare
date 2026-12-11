// Sessions of the logged-in doctor. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate):
//   GET  /api/doctor/sessions                        -> [{ id, date, startTime, endTime, type, room, status, maxPatients, bookedCount, nowServing }]
//   GET  /api/doctor/sessions/{id}                   -> { session, patients: [{ id, number, fullName, status }] }
//   POST /api/doctor/sessions/{id}/start | /end | /call-next
//   POST /api/doctor/appointments/{id}/complete | /no-show
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/doctorPatients";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

const orNull = async (request) => {
  try {
    return await request;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
};

export async function listMySessions() {
  if (!USE_MOCK) return api("/doctor/sessions");
  return mock.mockListSessions();
}

export async function getMySession(id) {
  if (!USE_MOCK) return orNull(api(`/doctor/sessions/${id}`));
  return orNull(Promise.resolve().then(() => mock.mockGetSession(id)));
}

export async function startSession(id) {
  if (!USE_MOCK) return api(`/doctor/sessions/${id}/start`, { method: "POST" });
  return mock.mockStartSession(id);
}

export async function endSession(id) {
  if (!USE_MOCK) return api(`/doctor/sessions/${id}/end`, { method: "POST" });
  return mock.mockEndSession(id);
}

export async function callNextPatient(id) {
  if (!USE_MOCK) return api(`/doctor/sessions/${id}/call-next`, { method: "POST" });
  return mock.mockCallNext(id);
}

export async function completeAppointment(sessionId, appointmentId) {
  if (!USE_MOCK) return api(`/doctor/appointments/${appointmentId}/complete`, { method: "POST" });
  return mock.mockComplete(sessionId, appointmentId);
}

export async function markNoShow(sessionId, appointmentId) {
  if (!USE_MOCK) return api(`/doctor/appointments/${appointmentId}/no-show`, { method: "POST" });
  return mock.mockNoShow(sessionId, appointmentId);
}