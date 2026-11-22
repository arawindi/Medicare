// Creates an appointment. Runs on the server only (called from a server action).
// USE_MOCK=true fakes the backend, including its booking rules, so error messages can be tested.
import { api } from "@/lib/api";
import { getSession } from "@/lib/services/catalogue";
import { bookingBlockedReason } from "@/lib/booking";
import { mockStore } from "@/lib/mock/store";

const USE_MOCK = process.env.USE_MOCK !== "false";

const httpError = (status, message) => Object.assign(new Error(message), { status });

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

  const number = session.maxPatients - session.numbersLeft + 1;
  // BR-06: start time + (number - 1) x minutes per patient (no delay in mock data)
  const [h, m] = session.startTime.split(":").map(Number);
  const total = h * 60 + m + (number - 1) * session.minutesPerPatient;
  const estimatedTime = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

  return {
    id: Date.now(),
    bookingReference: `MC-2026-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    appointmentNumber: number,
    estimatedTime,
    room: session.type === "PHYSICAL" ? session.room : null,
    status: "BOOKED",
    paymentStatus: "PENDING",
  };
}
