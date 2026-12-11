// Appointments for the logged-in patient. Runs on the server only.
// USE_MOCK=true fakes the backend, including its booking and cancellation rules.
import { api } from "@/lib/api";
import { getSession } from "@/lib/services/catalogue";
import { bookingBlockedReason, cancelBlockedReason } from "@/lib/booking";
import { mockStore } from "@/lib/mock/store";
import { MOCK_APPOINTMENTS } from "@/lib/mock/appointments";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

const httpError = (status, message) => Object.assign(new Error(message), { status });

function mockAppointments() {
  return [...mockStore.created, ...MOCK_APPOINTMENTS].map((a) =>
    mockStore.cancelled.has(a.id) ? { ...a, status: "CANCELLED" } : a
  );
}

export async function listMyAppointments() {
  if (!USE_MOCK) return api("/appointments/mine");
  return mockAppointments();
}

export async function createAppointment({ sessionId, reason }) {
  if (!USE_MOCK) {
    return api("/appointments", { method: "POST", body: { sessionId: Number(sessionId), reason } });
  }

  const session = await getSession(sessionId);
  if (!session) throw httpError(404, "Session not found.");

  // BR-04: one active appointment per session
  if (mockStore.mine.has(session.id)) {
    throw httpError(409, "You already have an active appointment in this session.");
  }
  // BR-03 and BR-05 (and session status)
  const blocked = bookingBlockedReason(session);
  if (blocked) throw httpError(409, blocked);

  mockStore.mine.add(session.id);

<<<<<<< Updated upstream
  const number = session.maxPatients - session.numbersLeft + 1;
=======
  const seededAllocated = Math.max(0, session.maxPatients - session.numbersLeft);
  const lastAllocated = Math.max(seededAllocated, mockStore.lastAllocated.get(session.id) ?? seededAllocated);
  const number = lastAllocated + 1;
  mockStore.lastAllocated.set(session.id, number);
>>>>>>> Stashed changes
  // BR-06: start time + (number - 1) x minutes per patient (no delay in mock data)
  const [h, m] = session.startTime.split(":").map(Number);
  const total = h * 60 + m + (number - 1) * session.minutesPerPatient;
  const estimatedTime = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

  const appointment = {
    id: Date.now(),
    bookingReference: `MC-2026-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    appointmentNumber: number,
    estimatedTime,
    room: session.type === "PHYSICAL" ? session.room : null,
    status: "BOOKED",
    paymentStatus: "PENDING",
  };
  const { id, date, startTime, endTime, type, room, status, doctor } = session;
  mockStore.created.unshift({
    ...appointment,
    session: {
      id, date, startTime, endTime, type, room, status, nowServing: null,
      doctor: { id: doctor.id, fullName: doctor.fullName, specialisation: doctor.specialisation },
    },
  });
  return appointment;
}

export async function cancelAppointment(appointmentId) {
  if (!USE_MOCK) return api(`/appointments/${appointmentId}/cancel`, { method: "POST" });

  const appointment = mockAppointments().find((a) => String(a.id) === String(appointmentId));
  if (!appointment) throw httpError(404, "Appointment not found.");

  const blocked = cancelBlockedReason(appointment);
  if (blocked) throw httpError(409, blocked);

  mockStore.cancelled.add(appointment.id);
<<<<<<< Updated upstream
  mockStore.mine.delete(appointment.session.id); // the number is released and the session can be booked again
=======
  mockStore.mine.delete(appointment.session.id); // only the active-booking guard is released; the appointment number is never reused
>>>>>>> Stashed changes
  return null;
}
