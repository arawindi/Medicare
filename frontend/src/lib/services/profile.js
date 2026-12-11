// The logged-in patient's own profile and password. Runs on the server only.
import { api } from "@/lib/api";
import { DEMO_PROFILE } from "@/lib/mock/account";
import { mockStore } from "@/lib/mock/store";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes
const MOCK_PASSWORD = "Test@1234";

const httpError = (status, message, fieldErrors) => Object.assign(new Error(message), { status, fieldErrors });

export async function getProfile() {
  if (USE_MOCK) return mockStore.profile ?? DEMO_PROFILE;
  return api("/patients/me");
}

// Only name, phone, email and address can change. NIC, date of birth and gender are fixed.
export async function updateProfile(values) {
  if (!USE_MOCK) return api("/patients/me", { method: "PUT", body: values });
  if (values.email.toLowerCase() === "taken@test.lk") {
    throw httpError(409, "Please correct the highlighted fields.", { email: "This email address is already used." });
  }
  mockStore.profile = { ...(mockStore.profile ?? DEMO_PROFILE), ...values };
  return mockStore.profile;
}

export async function changePassword({ currentPassword, newPassword }) {
  if (!USE_MOCK) return api("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
  // Mock mode checks the demo password but does not store the new one.
  if (currentPassword !== MOCK_PASSWORD) {
    throw httpError(400, "Please correct the highlighted fields.", { currentPassword: "Current password is incorrect." });
  }
  return null;
}
