const TZ = "Asia/Colombo";

export function formatDate(iso) {
  const d = new Date(iso.includes("T") ? iso : `${iso}T00:00:00+05:30`);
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

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ,
  });
}

export const NOTIFICATION_LABEL = {
  CALLED: "Called",
  THREE_AWAY: "3 numbers away",
  DELAYED: "Delayed",
  CANCELLED: "Cancelled",
  CONSULTATION_STARTED: "Consultation started",
};

export const GENDER_LABEL = { MALE: "Male", FEMALE: "Female", OTHER: "Other" };

// Badge colours (see data-tone in globals.css)
export const STATUS_TONE = {
  BOOKED: "info",
  ARRIVED: "warn",
  IN_CONSULTATION: undefined,
  COMPLETED: "success",
  NO_SHOW: "danger",
  CANCELLED: "danger",
};
export const PAYMENT_TONE = { PENDING: "warn", PAID: "success" };

// "Dr. Nimali Fernando" -> "NF"
export const initials = (name) =>
  name.replace(/^Dr\.?\s+/i, "").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
