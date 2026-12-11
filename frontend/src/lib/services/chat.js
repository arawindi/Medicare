// The online consultation (chat) for one appointment. Runs on the server only.
import { api } from "@/lib/api";
import { listMyAppointments } from "@/lib/services/appointments";
import { MOCK_MESSAGES } from "@/lib/mock/chat";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

// Returns { appointmentId, status: WAITING | ACTIVE | ENDED, doctor, messages }, or null when there is none (404).
export async function getConsultation(appointmentId) {
  if (!USE_MOCK) {
    try {
      return await api(`/consultations/${appointmentId}`);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  const appointment = (await listMyAppointments()).find((a) => String(a.id) === String(appointmentId));
  if (!appointment || appointment.session.type !== "ONLINE" || appointment.status === "CANCELLED") return null;

  const status = appointment.status === "COMPLETED" ? "ENDED" : appointment.status === "IN_CONSULTATION" ? "ACTIVE" : "WAITING";
  return {
    appointmentId: appointment.id,
    status,
    doctor: appointment.session.doctor,
    messages: status === "ACTIVE" ? MOCK_MESSAGES : [],
  };
}
