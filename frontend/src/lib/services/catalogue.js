// Public doctor and session data. Pages only call these functions.
// USE_MOCK=true (default) returns fake data; USE_MOCK=false calls Spring Boot (see API_CONTRACT.md).
import { api } from "@/lib/api";
import { SPECIALISATIONS, DOCTORS, SESSIONS } from "@/lib/mock/catalogue";
import { adjustSession } from "@/lib/mock/store";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

const withSessions = (doctor, sessions) => ({ ...doctor, sessions: sessions.map(adjustSession) });

async function orNull(request) {
  try {
    return await request;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export async function listSpecialisations() {
  if (USE_MOCK) return SPECIALISATIONS;
  return api("/specialisations");
}

export async function searchDoctors({ name = "", specialisation = "", date = "", type = "" } = {}) {
  if (!USE_MOCK) {
    const filters = Object.entries({ name, specialisation, date, type }).filter(([, v]) => v);
    const qs = new URLSearchParams(filters).toString();
    return api(`/doctors${qs ? `?${qs}` : ""}`);
  }

  const text = name.trim().toLowerCase();
  const filteringSessions = Boolean(date || type);
  return DOCTORS
    .filter((d) => !text || d.fullName.toLowerCase().includes(text))
    .filter((d) => !specialisation || d.specialisation === specialisation)
    .map((d) =>
      withSessions(d, SESSIONS.filter((s) => s.doctorId === d.id && (!date || s.date === date) && (!type || s.type === type)))
    )
    .filter((d) => !filteringSessions || d.sessions.length > 0);
}

export async function getDoctor(id) {
  if (!USE_MOCK) return orNull(api(`/doctors/${id}`));
  const doctor = DOCTORS.find((d) => String(d.id) === String(id));
  return doctor ? withSessions(doctor, SESSIONS.filter((s) => s.doctorId === doctor.id)) : null;
}

export async function getSession(id) {
  if (!USE_MOCK) return orNull(api(`/sessions/${id}`));
  const session = SESSIONS.find((s) => String(s.id) === String(id));
  return session ? { ...adjustSession(session), doctor: DOCTORS.find((d) => d.id === session.doctorId) } : null;
}
