// Admin data. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate):
//   GET  /api/admin/dashboard -> { stats: { usersByRole: { CUSTOMER, DOCTOR, MANAGER, ADMIN }, activeUsers, inactiveUsers, loginsToday, failedLoginsToday },
//                                  recentActivity: [audit entry] }
//   GET  /api/admin/users?q=&role=      -> [{ id, fullName, email, role, active, mustChangePassword, lastLoginAt, isSelf }]
//        isSelf is true for the admin who is asking (the backend knows who is logged in).
//   POST /api/admin/users               { fullName, email, role: "DOCTOR" | "MANAGER" } -> { temporaryPassword }
//   POST /api/admin/users/{id}/active   { active: true | false }   (409 if it is your own account)
//   POST /api/admin/users/{id}/reset-password -> { temporaryPassword }   (doctor and manager accounts only)
//   GET  /api/admin/audit?action=       -> [{ id, time, user, action, summary, ip }]  newest first, read only
// A temporary password is returned once, is changed at first login, and must never be stored or logged.
// The audit log never contains medical data or passwords.
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/admin";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function getAdminDashboard() {
  if (!USE_MOCK) return api("/admin/dashboard");
  return mock.mockAdminDashboard();
}

export async function listUsers({ q = "", role = "" } = {}) {
  if (!USE_MOCK) return api(`/admin/users?q=${encodeURIComponent(q)}&role=${encodeURIComponent(role)}`);
  return mock.mockListUsers({ q, role });
}

export async function createStaffAccount(values) {
  if (!USE_MOCK) return api("/admin/users", { method: "POST", body: values });
  return mock.mockCreateStaff(values);
}

export async function setUserActive(id, active) {
  if (!USE_MOCK) return api(`/admin/users/${id}/active`, { method: "POST", body: { active } });
  return mock.mockSetActive(id, active);
}

export async function resetStaffPassword(id) {
  if (!USE_MOCK) return api(`/admin/users/${id}/reset-password`, { method: "POST" });
  return mock.mockResetPassword(id);
}

export async function listAudit({ action = "" } = {}) {
  if (!USE_MOCK) return api(`/admin/audit?action=${encodeURIComponent(action)}`);
  return mock.mockListAudit({ action });
}