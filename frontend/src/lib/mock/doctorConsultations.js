// Fake online consultation records while USE_MOCK=true (kept until the dev server restarts).
// BR-09: a room exists only for an ONLINE appointment the doctor has started, and is read-only once it ends.
import { mockFindAppointment, mockComplete } from "@/lib/mock/doctorPatients";

const store = globalThis.__mockConsultations ?? (globalThis.__mockConsultations = new Map());

const httpError = (status, message) => Object.assign(new Error(message), { status });

function open(appointmentId) {
  const { session, patient } = mockFindAppointment(appointmentId);
  if (session.type !== "ONLINE" || (patient.status !== "IN_CONSULTATION" && patient.status !== "COMPLETED")) {
    throw httpError(404, "Consultation not found.");
  }
  if (!store.has(patient.id)) {
    store.set(patient.id, {
      messages: [{ id: 1, sender: "PATIENT", text: "Hello doctor, I can see you have started the consultation.", sentAt: new Date().toISOString() }],
      summary: null,
    });
  }
  return { session, patient, record: store.get(patient.id) };
}

export function mockGetConsultation(appointmentId) {
  const { session, patient, record } = open(appointmentId);
  return {
    appointmentId: patient.id,
    sessionId: session.id,
    patientName: patient.fullName,
    ended: patient.status === "COMPLETED",
    messages: [...record.messages],
    summary: record.summary,
  };
}

export function mockSendMessage(appointmentId, text) {
  const { patient, record } = open(appointmentId);
  if (patient.status === "COMPLETED") throw httpError(409, "This consultation has ended. The chat is read-only.");
  const message = { id: record.messages.length + 1, sender: "DOCTOR", text, sentAt: new Date().toISOString() };
  record.messages.push(message);
  return message;
}

export function mockEndConsultation(appointmentId, summary) {
  const { session, patient, record } = open(appointmentId);
  if (patient.status === "COMPLETED") throw httpError(409, "This consultation has already ended.");
  record.summary = summary;
  mockComplete(session.id, patient.id);
}