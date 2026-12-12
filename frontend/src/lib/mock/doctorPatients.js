// Fake patients and the doctor's actions while USE_MOCK=true. Keeps its state until the dev server restarts.
// It follows the real rules: BR-08 status flow, and a session can only be started on its own day.
import { mockDoctorSessions } from "@/lib/mock/doctor";
import { todayColombo } from "@/lib/today";

const NAMES = [
  "Kamal Perera", "Nadeesha Silva", "Ishara Fernando", "Chamara Jayasuriya", "Dilini Wijesinghe", "Roshan Gunawardena",
  "Sachini Herath", "Tharaka Bandara", "Malsha Ranasinghe", "Pradeep Rajapaksa", "Anushka De Silva", "Lahiru Samarasinghe",
];

const state = globalThis.__mockDoctor ?? (globalThis.__mockDoctor = { patients: new Map(), sessions: new Map() });

const httpError = (status, message) => Object.assign(new Error(message), { status });

function seedPatients(session) {
  const statusFor = (n) => {
    if (session.status === "COMPLETED") return n === 5 ? "NO_SHOW" : "COMPLETED";
    if (session.status === "IN_PROGRESS") {
      if (n < session.nowServing) return "COMPLETED";
      if (n === session.nowServing) return "IN_CONSULTATION";
      return n <= session.nowServing + 2 ? "ARRIVED" : "BOOKED";
    }
    return "BOOKED";
  };
  return Array.from({ length: session.bookedCount }, (_, i) => ({
    id: session.id * 100 + (i + 1),
    number: i + 1,
    fullName: NAMES[i % NAMES.length],
    status: statusFor(i + 1),
  }));
}

function load(sessionId) {
  const base = mockDoctorSessions().find((s) => String(s.id) === String(sessionId));
  if (!base) throw httpError(404, "Session not found.");
  if (!state.patients.has(base.id)) state.patients.set(base.id, seedPatients(base));
  return { session: { ...base, ...(state.sessions.get(base.id) ?? {}) }, patients: state.patients.get(base.id) };
}

export function mockListSessions() {
  return mockDoctorSessions().map((s) => ({ ...s, ...(state.sessions.get(s.id) ?? {}) }));
}

export function mockGetSession(sessionId) {
  const { session, patients } = load(sessionId);
  return { session, patients: patients.map((p) => ({ ...p })) };
}

export function mockStartSession(sessionId) {
  const { session } = load(sessionId);
  if (session.status !== "SCHEDULED" && session.status !== "OPEN") throw httpError(409, "This session cannot be started.");
  if (session.date !== todayColombo()) throw httpError(409, "A session can only be started on its own day.");
  state.sessions.set(session.id, { status: "IN_PROGRESS", nowServing: null });
}

export function mockEndSession(sessionId) {
  const { session, patients } = load(sessionId);
  if (session.status !== "IN_PROGRESS") throw httpError(409, "This session is not running.");
  if (patients.some((p) => p.status === "IN_CONSULTATION")) throw httpError(409, "Complete the current patient before ending the session.");
  state.sessions.set(session.id, { status: "COMPLETED", nowServing: null });
}

export function mockCallNext(sessionId) {
  const { session, patients } = load(sessionId);
  if (session.status !== "IN_PROGRESS") throw httpError(409, "Start the session first.");
  if (patients.some((p) => p.status === "IN_CONSULTATION")) throw httpError(409, "Complete or mark the current patient first.");
  // Physical patients must be checked in at reception (ARRIVED). Online patients go straight from BOOKED.
  const waiting = session.type === "ONLINE" ? "BOOKED" : "ARRIVED";
  const next = [...patients].sort((a, b) => a.number - b.number).find((p) => p.status === waiting);
  if (!next) throw httpError(409, session.type === "ONLINE" ? "No patients are waiting." : "No checked-in patients are waiting. Patients must be checked in at reception first.");
  next.status = "IN_CONSULTATION";
  state.sessions.set(session.id, { status: "IN_PROGRESS", nowServing: next.number });
}

function findPatient(sessionId, appointmentId) {
  const { session, patients } = load(sessionId);
  const patient = patients.find((p) => String(p.id) === String(appointmentId));
  if (!patient) throw httpError(404, "Appointment not found.");
  return { session, patient };
}

export function mockComplete(sessionId, appointmentId) {
  const { patient } = findPatient(sessionId, appointmentId);
  if (patient.status !== "IN_CONSULTATION") throw httpError(409, "Only the patient in consultation can be completed.");
  patient.status = "COMPLETED";
}

export function mockNoShow(sessionId, appointmentId) {
  const { session, patient } = findPatient(sessionId, appointmentId);
  if (session.status !== "IN_PROGRESS") throw httpError(409, "Start the session first.");
  if (patient.status !== "BOOKED" && patient.status !== "ARRIVED") throw httpError(409, "This patient cannot be marked as no-show.");
  patient.status = "NO_SHOW";
}


export function mockFindAppointment(appointmentId) {
  const sessionId = Math.floor(Number(appointmentId) / 100);
  return findPatient(sessionId, appointmentId);
}