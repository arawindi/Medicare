const TZ = "Asia/Colombo";

export function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00+05:30`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function formatLKR(amount) {
  return `LKR ${Number(amount).toLocaleString("en-US")}`;
}

export const STATUS_LABEL = {
  SCHEDULED: "Scheduled",
  OPEN: "Open for booking",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const APPOINTMENT_STATUS_LABEL = {
  BOOKED: "Booked",
  ARRIVED: "Arrived",
  IN_CONSULTATION: "In consultation",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
  CANCELLED: "Cancelled",
};

export const PAYMENT_LABEL = { PENDING: "Payment pending", PAID: "Paid" };
