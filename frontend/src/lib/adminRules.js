// Admin labels and the staff account validation, used on the client and again on the server.
export const ROLE_LABEL = { CUSTOMER: "Patient", DOCTOR: "Doctor", MANAGER: "Manager", ADMIN: "Admin" };

export const ROLE_FILTER_OPTIONS = [
  { value: "CUSTOMER", label: "Patient" },
  { value: "DOCTOR", label: "Doctor" },
  { value: "MANAGER", label: "Manager" },
  { value: "ADMIN", label: "Admin" },
];

// Only an admin creates these two kinds of account.
export const STAFF_ROLE_OPTIONS = [
  { value: "DOCTOR", label: "Doctor" },
  { value: "MANAGER", label: "Manager" },
];

export const AUDIT_ACTIONS = [
  { value: "LOGIN", label: "Login" },
  { value: "LOGIN_FAILED", label: "Failed login" },
  { value: "ACCOUNT_CREATED", label: "Account created" },
  { value: "ACCOUNT_STATUS_CHANGED", label: "Account activated or deactivated" },
  { value: "PASSWORD_RESET", label: "Password reset" },
  { value: "SESSION_CANCELLED", label: "Session cancelled" },
  { value: "CONSULTATION_OPENED", label: "Consultation record opened" },
];

export const ACTION_LABEL = Object.fromEntries(AUDIT_ACTIONS.map((a) => [a.value, a.label]));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateStaffAccount(values) {
  const errors = {};
  const fullName = String(values?.fullName ?? "").trim();
  const email = String(values?.email ?? "").trim().toLowerCase();
  const role = String(values?.role ?? "");

  if (fullName.length < 3 || fullName.length > 100) errors.fullName = "Enter the full name (3 to 100 characters).";
  if (!EMAIL.test(email) || email.length > 254) errors.email = "Enter a valid email address.";
  if (role !== "DOCTOR" && role !== "MANAGER") errors.role = "Select doctor or manager.";

  return { errors, clean: { fullName, email, role } };
}