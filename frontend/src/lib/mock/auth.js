const seed = () => new Map([
  ["patient@test.lk", { password: "Test@1234", role: "CUSTOMER" }],
  ["abc@gmail.com", { password: "Test@1234", role: "CUSTOMER", fullName: "ABC" }],
  ["doctor@test.lk", { password: "Test@1234", role: "DOCTOR" }],
  ["manager@test.lk", { password: "Test@1234", role: "MANAGER" }],
  ["admin@test.lk", { password: "Test@1234", role: "ADMIN" }],
]);

const users = globalThis.__mockAuth ?? (globalThis.__mockAuth = seed());

export function mockFindUser(email) {
  return users.get(String(email).trim().toLowerCase()) ?? null;
}

export function mockRegisterCustomer({ email, password }) {
  const cleanEmail = String(email).trim().toLowerCase();
  if (users.has(cleanEmail)) {
    throw Object.assign(new Error("An account with this email already exists."), {
      status: 409,
      fieldErrors: { email: "An account with this email already exists." },
    });
  }
  users.set(cleanEmail, { password: String(password), role: "CUSTOMER" });
}
