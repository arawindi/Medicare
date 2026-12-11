// Manager dashboard data. Runs on the server only.
// USE_MOCK=true (default) returns fake data; USE_MOCK=false calls Spring Boot.
// Assumed endpoint (confirm with the backend teammate): GET /api/manager/dashboard
//   -> { todaySessions: [{ id, doctorName, specialisation, startTime, endTime, type, room, status, nowServing, bookedCount, maxPatients }],
//        report: { appointmentsPerDay: [{ date, count }], physicalCount, onlineCount, noShowRate, revenue,
//                  topDoctors: [{ name, appointments }], ratings: [{ doctorName, average, count }] } }
import { api } from "@/lib/api";
import { mockManagerDashboard } from "@/lib/mock/manager";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function getManagerDashboard() {
  if (!USE_MOCK) return api("/manager/dashboard");
  return mockManagerDashboard();
}