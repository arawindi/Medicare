// Fake sessions while USE_MOCK=true (kept until the dev server restarts). Fictional data only.
// It mimics the backend rules: BR-02 overlaps, edit only before a session starts, delay, cancel.
import { todayColombo } from "@/lib/today";
import { mockListDoctors } from "@/lib/mock/managerDoctors";
import { mockList } from "@/lib/mock/managerCatalogue";

function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function seed() {
  const today = todayColombo();
  const s = (id, day, doctorId, type, roomId, startTime, endTime, maxPatients, minutesPerPatient, fee, status, bookedCount) => ({
    id, date: addDays(today, day), doctorId, type, roomId, startTime, endTime, maxPatients, minutesPerPatient, fee, status, delayMinutes: 0, bookedCount,
  });
  return [
    s(1, 0, 1, "PHYSICAL", 3, "09:00", "12:00", 12, 15, 3500, "IN_PROGRESS", 9),
    s(2, 0, 3, "ONLINE", null, "18:00", "20:00", 8, 15, 3200, "OPEN", 3),
    s(3, 1, 2, "PHYSICAL", 1, "14:00", "17:00", 15, 10, 3000, "SCHEDULED", 6),
    s(4, 2, 1, "PHYSICAL", 3, "09:00", "12:00", 12, 15, 3500, "OPEN", 5),
    s(5, -3, 4, "PHYSICAL", 2, "07:00", "09:00", 10, 10, 2500, "COMPLETED", 10),
  ];
}

const store = globalThis.__mockManagerSessions ?? (globalThis.__mockManagerSessions = { nextId: 100, sessions: seed() });

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });
const EDITABLE = ["SCHEDULED", "OPEN"];
const CHANGEABLE = ["SCHEDULED", "OPEN", "IN_PROGRESS"];

// The real API returns doctorName and roomName too.
const withNames = (s) => ({
  ...s,
  doctorName: mockListDoctors().find((d) => d.id === s.doctorId)?.fullName ?? "Unknown",
  roomName: s.roomId == null ? null : (mockList("room").find((r) => r.id === s.roomId)?.name ?? "Unknown"),
});

const overlaps = (a, b) => a.startTime < b.endTime && b.startTime < a.endTime;

function find(id) {
  const session = store.sessions.find((s) => String(s.id) === String(id));
  if (!session) throw httpError(404, "Session not found.");
  return session;
}

export function mockListSessions() {
  return store.sessions.map(withNames).sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
}

export function mockGetSession(id) {
  return withNames(find(id));
}

export function mockSaveSession(id, values) {
  const existing = id == null ? null : find(id);
  if (existing && !EDITABLE.includes(existing.status)) throw httpError(409, "Only sessions that have not started can be edited.");

  // BR-02: a doctor cannot have overlapping sessions, and a room cannot be used twice at the same time.
  const others = store.sessions.filter((s) => s !== existing && s.status !== "CANCELLED" && s.date === values.date);
  const fieldErrors = {};
  if (others.some((s) => s.doctorId === values.doctorId && overlaps(s, values))) {
    fieldErrors.startTime = "This doctor already has a session that overlaps this time.";
  }
  if (values.type === "PHYSICAL" && others.some((s) => s.type === "PHYSICAL" && s.roomId === values.roomId && overlaps(s, values))) {
    fieldErrors.roomId = "This room is already used by another session at this time.";
  }
  if (existing && values.maxPatients < existing.bookedCount) {
    fieldErrors.maxPatients = `${existing.bookedCount} patients have already booked this session.`;
  }
  if (Object.keys(fieldErrors).length) throw httpError(409, "Please fix the highlighted fields.", fieldErrors);

  if (existing) Object.assign(existing, values);
  else store.sessions.push({ id: store.nextId++, ...values, status: "OPEN", delayMinutes: 0, bookedCount: 0 });
}

export function mockDelaySession(id, minutes) {
  const s = find(id);
  if (!CHANGEABLE.includes(s.status)) throw httpError(409, "This session can no longer be delayed.");
  if (s.delayMinutes + minutes > 480) throw httpError(409, "A session can be delayed by 480 minutes in total.");
  s.delayMinutes += minutes;
}

// The session and its appointments are kept with a CANCELLED status (BR-11), not deleted.
export function mockCancelSession(id) {
  const s = find(id);
  if (!CHANGEABLE.includes(s.status)) throw httpError(409, "This session can no longer be cancelled.");
  s.status = "CANCELLED";
  return { cancelledAppointments: s.bookedCount };
}


// Used by the reception mock: today's sessions, and taking the next appointment number (BR-03).
export function mockSessionsOnDate(date) {
  return store.sessions.filter((s) => s.date === date).map(withNames);
}

export function mockTakeNumber(id) {
  const s = find(id);
  if (!CHANGEABLE.includes(s.status)) throw httpError(409, "This session is not open for bookings.");
  if (s.bookedCount >= s.maxPatients) throw httpError(409, "No numbers are left in this session.");
  s.bookedCount += 1;
  return { number: s.bookedCount, session: withNames(s) };
}