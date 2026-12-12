// Fake users and audit log while USE_MOCK=true (kept until the dev server restarts).
// Fictional people only. IP addresses are from the documentation ranges (192.0.2.x, 198.51.100.x).
// The audit log holds no passwords and no medical data.
import { randomBytes } from "node:crypto";

const ADMIN_EMAIL = "admin@test.lk";
const minutesAgo = (n) => new Date(Date.now() - n * 60000).toISOString();

function seed() {
  const user = (id, fullName, email, role, active, lastLoginMinutes, extra = {}) => ({
    id, fullName, email, role, active, mustChangePassword: false,
    lastLoginAt: lastLoginMinutes == null ? null : minutesAgo(lastLoginMinutes), isSelf: false, ...extra,
  });
  const audit = (id, minutes, actor, action, summary, ip) => ({ id, time: minutesAgo(minutes), user: actor, action, summary, ip });
  return {
    nextUserId: 100,
    nextAuditId: 100,
    users: [
      user(1, "Nuwan Admin", ADMIN_EMAIL, "ADMIN", true, 1, { isSelf: true }),
      user(2, "Mala Manager", "manager@test.lk", "MANAGER", true, 35),
      user(3, "Dr. Nimali Fernando", "doctor@test.lk", "DOCTOR", true, 50),
      user(4, "Kamal Perera", "patient@test.lk", "CUSTOMER", true, 120),
      user(5, "Dr. Kasun Rathnayake", "kasun.rathnayake@medichannel.test", "DOCTOR", true, 300, { mustChangePassword: true }),
      user(6, "Dr. Ayesha Mendis", "ayesha.mendis@medichannel.test", "DOCTOR", false, 20000),
      user(7, "Sachini Herath", "sachini.herath@medichannel.test", "CUSTOMER", true, 600),
      user(8, "Pradeep Rajapaksa", "pradeep.rajapaksa@medichannel.test", "CUSTOMER", true, null),
    ],
    audit: [
      audit(1, 1, ADMIN_EMAIL, "LOGIN", "Signed in", "192.0.2.10"),
      audit(2, 35, "manager@test.lk", "LOGIN", "Signed in", "192.0.2.21"),
      audit(3, 50, "doctor@test.lk", "LOGIN", "Signed in", "192.0.2.34"),
      audit(4, 52, "doctor@test.lk", "CONSULTATION_OPENED", "Consultation record opened for appointment 20201", "192.0.2.34"),
      audit(5, 70, "manager@test.lk", "SESSION_CANCELLED", "Session 4 cancelled, 5 appointments cancelled", "192.0.2.21"),
      audit(6, 95, "unknown@example.test", "LOGIN_FAILED", "Wrong email or password", "198.51.100.7"),
      audit(7, 96, "unknown@example.test", "LOGIN_FAILED", "Wrong email or password", "198.51.100.7"),
      audit(8, 120, "patient@test.lk", "LOGIN", "Signed in", "192.0.2.58"),
      audit(9, 1500, ADMIN_EMAIL, "ACCOUNT_CREATED", "Created doctor account kasun.rathnayake@medichannel.test", "192.0.2.10"),
      audit(10, 3000, ADMIN_EMAIL, "ACCOUNT_STATUS_CHANGED", "Deactivated ayesha.mendis@medichannel.test", "192.0.2.10"),
    ],
  };
}

const store = globalThis.__mockAdmin ?? (globalThis.__mockAdmin = seed());

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });
const colomboDay = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });

function addAudit(action, summary) {
  store.audit.push({ id: store.nextAuditId++, time: new Date().toISOString(), user: ADMIN_EMAIL, action, summary, ip: "192.0.2.10" });
}

// 12 characters: letters, a digit and a symbol (BR-10). The real backend makes its own.
function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  for (const b of randomBytes(10)) s += chars[b % chars.length];
  return `${s}#7`;
}

function find(id) {
  const user = store.users.find((u) => String(u.id) === String(id));
  if (!user) throw httpError(404, "User not found.");
  return user;
}

export function mockListUsers({ q = "", role = "" } = {}) {
  const term = q.trim().toLowerCase();
  return store.users
    .filter((u) => (!role || u.role === role) && (!term || u.fullName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)))
    .map((u) => ({ ...u }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function mockCreateStaff({ fullName, email, role }) {
  if (store.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw httpError(409, "Already exists.", { email: "An account with this email already exists." });
  }
  store.users.push({ id: store.nextUserId++, fullName, email, role, active: true, mustChangePassword: true, lastLoginAt: null, isSelf: false });
  addAudit("ACCOUNT_CREATED", `Created ${role.toLowerCase()} account ${email}`);
  return { temporaryPassword: tempPassword() };
}

export function mockSetActive(id, active) {
  const user = find(id);
  if (user.isSelf) throw httpError(409, "You cannot deactivate your own account.");
  if (user.active === active) throw httpError(409, active ? "This account is already active." : "This account is already deactivated.");
  user.active = active;
  addAudit("ACCOUNT_STATUS_CHANGED", `${active ? "Activated" : "Deactivated"} ${user.email}`);
}

export function mockResetPassword(id) {
  const user = find(id);
  if (user.role !== "DOCTOR" && user.role !== "MANAGER") throw httpError(409, "Only doctor and manager passwords can be reset here.");
  user.mustChangePassword = true;
  addAudit("PASSWORD_RESET", `Password reset for ${user.email}`);
  return { temporaryPassword: tempPassword() };
}

export function mockListAudit({ action = "" } = {}) {
  return store.audit
    .filter((a) => !action || a.action === action)
    .map((a) => ({ ...a }))
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, 100);
}

export function mockAdminDashboard() {
  const today = colomboDay(new Date().toISOString());
  const countRole = (role) => store.users.filter((u) => u.role === role).length;
  const todays = (action) => store.audit.filter((a) => a.action === action && colomboDay(a.time) === today).length;
  return {
    stats: {
      usersByRole: { CUSTOMER: countRole("CUSTOMER"), DOCTOR: countRole("DOCTOR"), MANAGER: countRole("MANAGER"), ADMIN: countRole("ADMIN") },
      activeUsers: store.users.filter((u) => u.active).length,
      inactiveUsers: store.users.filter((u) => !u.active).length,
      loginsToday: todays("LOGIN"),
      failedLoginsToday: todays("LOGIN_FAILED"),
    },
    recentActivity: mockListAudit().slice(0, 5),
  };
}