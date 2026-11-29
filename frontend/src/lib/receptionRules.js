// Reception rules used on the client and again on the server. BR-10: NIC and phone formats.
const NIC = /^(\d{9}[VvXx]|\d{12})$/;
const PHONE = /^07\d{8}$/;

export const PAYMENT_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
];

export const PAYMENT_METHOD_OPTIONS = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
];

export function validateWalkIn(values) {
  const errors = {};
  const sessionId = Number(values?.sessionId);
  const fullName = String(values?.fullName ?? "").trim();
  const phone = String(values?.phone ?? "").trim();
  const nic = String(values?.nic ?? "").trim().toUpperCase();

  if (!Number.isInteger(sessionId) || sessionId <= 0) errors.sessionId = "Select a session.";
  if (fullName.length < 3 || fullName.length > 100) errors.fullName = "Enter the patient's full name (3 to 100 characters).";
  if (!PHONE.test(phone)) errors.phone = "Enter a phone number like 0712345678.";
  if (!NIC.test(nic)) errors.nic = "Enter a valid NIC (9 digits and V or X, or 12 digits).";

  return { errors, clean: { sessionId, fullName, phone, nic } };
}

export function validatePayment(values) {
  const errors = {};
  const status = String(values?.status ?? "");
  const method = String(values?.method ?? "");
  if (status !== "PENDING" && status !== "PAID") errors.status = "Select the payment status.";
  if (status === "PAID" && method !== "CASH" && method !== "CARD") errors.method = "Select how the patient paid.";
  return { errors, clean: { status, method: status === "PAID" ? method : null } };
}