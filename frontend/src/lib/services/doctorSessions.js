// Sessions of the logged-in doctor. Runs on the server only.
// USE_MOCK=true (default) returns fake data; USE_MOCK=false calls Spring Boot.
// Assumed endpoint (confirm with the backend teammate): GET /api/doctor/sessions
//   -> [{ id, date, startTime, endTime, type, room, status, maxPatients, bookedCount, nowServing }]
import { api } from "@/lib/api";
import { mockDoctorSessions } from "@/lib/mock/doctor";

const USE_MOCK = process.env.USE_MOCK !== "false";

export async function listMySessions() {
  if (!USE_MOCK) return api("/doctor/sessions");
  return mockDoctorSessions();
}