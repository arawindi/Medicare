// Fake appointments for today's reception while USE_MOCK=true (kept until the dev server restarts).
// Built from today's sessions. Fictional people only. It never holds a reason for visit or any medical data:
// the manager must not see those.
import { todayColombo } from "@/lib/today";
import { mockSessionsOnDate, mockTakeNumber } from "@/lib/mock/managerSessions";

const NAMES = [
  "Kamal Perera", "Nadeesha Silva", "Ishara Fernando", "Chamara Jayasuriya", "Dilini Wijesinghe", "Roshan Gunawardena",
  "Sachini Herath", "Tharaka Bandara", "Malsha Ranasinghe", "Pradeep Rajapaksa", "Anushka De Silva", "Lahiru Samarasinghe",
];

const store = globalThis.__mockReception ?? (globalThis.__mockReception = { seededFor: null, nextId: 1, appointments: [] });

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });

function addMinutes(time, minutes) {
  const [h, m] = time.split(":").map(Number);
  const t = h * 60 + m + minutes;
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

// BR-06: estimated time = start + (number - 1) x minutes per patient + session delay.
const estimate = (s, n) => addMinutes(s.startTime, (n - 1) * s.minutesPerPatient + s.delayMinutes);

const reference = (date, id) => `MC-${date.replaceAll("-", "").slice(2)}-${String(id).padStart(4, "0")}`;

function ensureSeeded() {
  const today = todayColombo();
  if (store.seededFor === today) return;
  store.seededFor = today;
  store.appointments = [];
  for (const s of mockSessionsOnDate(today)) {
    for (let n = 1; n <= s.bookedCount; n++) {
      let status = "BOOKED";
      let paymentStatus = "PENDING";
      let paymentMethod = null;
      if (s.status === "IN_PROGRESS" && s.type === "PHYSICAL") {
        if (n <= 3) { status = "COMPLETED"; paymentStatus = "PAID"; paymentMethod = "CASH"; }
        else if (n === 4) { status = "IN_CONSULTATION"; paymentStatus = "PAID"; paymentMethod = "CARD"; }
        else if (n <= 6) status = "ARRIVED";
      }
      const id = store.nextId++;
      store.appointments.push({
        id, reference: reference(today, id), sessionId: s.id, number: n,
        patientName: NAMES[(n + s.id * 3) % NAMES.length], status, paymentStatus, paymentMethod,
      });
    }
  }
}

function view(a, s) {
  return {
    id: a.id,
    reference: a.reference,
    sessionId: a.sessionId,
    number: a.number,
    patientName: a.patientName,
    status: s.status === "CANCELLED" ? "CANCELLED" : a.status,
    paymentStatus: a.paymentStatus,
    paymentMethod: a.paymentMethod,
    doctorName: s.doctorName,
    startTime: s.startTime,
    endTime: s.endTime,
    type: s.type,
    roomName: s.roomName,
    estimatedTime: estimate(s, a.number),
  };
}

function findAppointment(id) {
  ensureSeeded();
  const a = store.appointments.find((x) => String(x.id) === String(id));
  if (!a) throw httpError(404, "Appointment not found.");
  const s = mockSessionsOnDate(todayColombo()).find((x) => x.id === a.sessionId);
  return { a, s };
}

export function mockListToday({ q = "" } = {}) {
  ensureSeeded();
  const sessions = mockSessionsOnDate(todayColombo());
  const term = q.trim().toLowerCase();
  return store.appointments
    .map((a) => view(a, sessions.find((s) => s.id === a.sessionId)))
    .filter((v) => !term || v.patientName.toLowerCase().includes(term) || v.reference.toLowerCase().includes(term) || String(v.number) === term)
    .sort((x, y) => `${x.startTime}${String(x.number).padStart(3, "0")}`.localeCompare(`${y.startTime}${String(y.number).padStart(3, "0")}`));
}

// BR-08: BOOKED -> ARRIVED, physical appointments only.
export function mockCheckIn(id) {
  const { a, s } = findAppointment(id);
  if (s.type !== "PHYSICAL") throw httpError(409, "Online appointments do not check in at reception.");
  if (s.status === "CANCELLED" || a.status !== "BOOKED") throw httpError(409, "Only booked appointments can be checked in.");
  a.status = "ARRIVED";
}

export function mockRecordPayment(id, { status, method }) {
  const { a, s } = findAppointment(id);
  if (s.status === "CANCELLED" || a.status === "CANCELLED") throw httpError(409, "This appointment is cancelled.");
  a.paymentStatus = status;
  a.paymentMethod = status === "PAID" ? method : null;
}

export function mockWalkInOptions() {
  return mockSessionsOnDate(todayColombo())
    .filter((s) => s.type === "PHYSICAL" && ["SCHEDULED", "OPEN", "IN_PROGRESS"].includes(s.status) && s.bookedCount < s.maxPatients)
    .map((s) => ({
      id: s.id, doctorName: s.doctorName, startTime: s.startTime, endTime: s.endTime, roomName: s.roomName,
      numbersLeft: s.maxPatients - s.bookedCount,
    }));
}

// Walk-in booking. The NIC is only used to check BR-04 here; the phone number is not kept in the mock.
export function mockWalkIn({ sessionId, fullName, nic }) {
  ensureSeeded();
  const session = mockSessionsOnDate(todayColombo()).find((s) => s.id === sessionId);
  if (!session) throw httpError(404, "Session not found.");
  if (session.type !== "PHYSICAL") throw httpError(409, "Walk-in bookings are for physical sessions.", { sessionId: "Choose a physical session." });
  // BR-04: one active appointment per patient in a session.
  if (store.appointments.some((a) => a.sessionId === sessionId && a.status !== "CANCELLED" && a._nic === nic)) {
    throw httpError(409, "Already booked.", { nic: "This patient already has an appointment in this session." });
  }
  let taken;
  try {
    taken = mockTakeNumber(sessionId); // BR-03: the next number, never above the maximum
  } catch (err) {
    if (err.status === 409) throw httpError(409, err.message, { sessionId: err.message });
    throw err;
  }
  const id = store.nextId++;
  const a = {
    id, reference: reference(todayColombo(), id), sessionId, number: taken.number, patientName: fullName,
    status: "ARRIVED", paymentStatus: "PENDING", paymentMethod: null, _nic: nic,
  };
  store.appointments.push(a);
  const v = view(a, taken.session);
  return {
    reference: v.reference, number: v.number, estimatedTime: v.estimatedTime, doctorName: v.doctorName,
    roomName: v.roomName, startTime: v.startTime, patientName: v.patientName,
  };
}