// Online consultation of the logged-in doctor. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate):
//   GET  /api/doctor/consultations/{appointmentId} -> { appointmentId, sessionId, patientName, ended, messages: [{ id, sender, text, sentAt }], summary }
//   POST /api/doctor/consultations/{appointmentId}/messages  { text }
//   POST /api/doctor/consultations/{appointmentId}/end       { diagnosis, advice, prescription: [{ medicine, dosage, frequency, duration }] }
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/doctorConsultations";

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

export async function getConsultation(id) {
  if (!USE_MOCK) return orNull(api(`/doctor/consultations/${id}`));
  return orNull(Promise.resolve().then(() => mock.mockGetConsultation(id)));
}

export async function sendMessage(id, text) {
  if (!USE_MOCK) return api(`/doctor/consultations/${id}/messages`, { method: "POST", body: { text } });
  return mock.mockSendMessage(id, text);
}

export async function endConsultation(id, summary) {
  if (!USE_MOCK) return api(`/doctor/consultations/${id}/end`, { method: "POST", body: summary });
  return mock.mockEndConsultation(id, summary);
}