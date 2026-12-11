// Sessions for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate):
//   GET  /api/manager/sessions          -> [{ id, doctorId, doctorName, date, startTime, endTime, type, roomId, roomName,
//                                             maxPatients, minutesPerPatient, fee, status, delayMinutes, bookedCount }]
//   GET  /api/manager/sessions/{id}     -> one session (404 if missing)
//   POST /api/manager/sessions          { doctorId, date, startTime, endTime, type, roomId, maxPatients, minutesPerPatient, fee }
//   PUT  /api/manager/sessions/{id}     same body
//   POST /api/manager/sessions/{id}/delay   { minutes }   -> recalculates estimated times, notifies patients
//   POST /api/manager/sessions/{id}/cancel                -> { cancelledAppointments }, cancels every appointment, notifies patients
// BR-02 overlaps: 409 with { fieldErrors: { startTime: "...", roomId: "..." } }.
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerSessions";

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

export async function listSessions() {
  if (!USE_MOCK) return api("/manager/sessions");
  return mock.mockListSessions();
}

export async function getSession(id) {
  if (!USE_MOCK) return orNull(api(`/manager/sessions/${id}`));
  return orNull(Promise.resolve().then(() => mock.mockGetSession(id)));
}

export async function saveSession(id, values) {
  if (!USE_MOCK) {
    return id == null
      ? api("/manager/sessions", { method: "POST", body: values })
      : api(`/manager/sessions/${id}`, { method: "PUT", body: values });
  }
  return mock.mockSaveSession(id, values);
}

export async function delaySession(id, minutes) {
  if (!USE_MOCK) return api(`/manager/sessions/${id}/delay`, { method: "POST", body: { minutes } });
  return mock.mockDelaySession(id, minutes);
}

export async function cancelSession(id) {
  if (!USE_MOCK) return api(`/manager/sessions/${id}/cancel`, { method: "POST" });
  return mock.mockCancelSession(id);
}