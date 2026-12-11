// Consultation summary and feedback for the logged-in patient. Runs on the server only.
import { api } from "@/lib/api";
import { listMyAppointments } from "@/lib/services/appointments";
import { MOCK_SUMMARIES } from "@/lib/mock/consultations";
import { mockStore } from "@/lib/mock/store";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

const httpError = (status, message) => Object.assign(new Error(message), { status });

// The summary of one COMPLETED appointment, or null when there is none (404).
export async function getSummary(appointmentId) {
  if (!USE_MOCK) {
    try {
      return await api(`/appointments/${appointmentId}/summary`);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }
  const appointment = (await listMyAppointments()).find((a) => String(a.id) === String(appointmentId));
  const consultation = appointment && MOCK_SUMMARIES[appointment.id];
  if (!appointment || appointment.status !== "COMPLETED" || !consultation) return null;
  return { appointment, consultation, feedback: mockStore.feedback.get(appointment.id) ?? null };
}

// One feedback per appointment (rating 1 to 5 and an optional comment).
export async function submitFeedback({ appointmentId, rating, comment }) {
  if (!USE_MOCK) {
    return api(`/appointments/${appointmentId}/feedback`, { method: "POST", body: { rating, comment } });
  }
  const summary = await getSummary(appointmentId);
  if (!summary) throw httpError(404, "Appointment not found.");
  if (mockStore.feedback.has(summary.appointment.id)) {
    throw httpError(409, "You have already given feedback for this appointment.");
  }
  const feedback = { rating, comment };
  mockStore.feedback.set(summary.appointment.id, feedback);
  return feedback;
}
