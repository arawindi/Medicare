// Session rules BR-01 used on the client and again on the server. BR-02 (overlaps) is checked by the backend.
import { todayColombo } from "@/lib/today";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const int = (v) => (/^\d+$/.test(String(v ?? "").trim()) ? Number(v) : NaN);

export const SESSION_TYPE_OPTIONS = [
  { value: "PHYSICAL", label: "Physical" },
  { value: "ONLINE", label: "Online" },
];

export function validateSession(values, { isNew }) {
  const errors = {};
  const doctorId = Number(values?.doctorId);
  const date = String(values?.date ?? "").trim();
  const startTime = String(values?.startTime ?? "").trim();
  const endTime = String(values?.endTime ?? "").trim();
  const type = String(values?.type ?? "");
  const roomId = Number(values?.roomId);
  const maxPatients = int(values?.maxPatients);
  const minutesPerPatient = int(values?.minutesPerPatient);
  const feeText = String(values?.fee ?? "").trim();
  const fee = Number(feeText);

  if (!Number.isInteger(doctorId) || doctorId <= 0) errors.doctorId = "Select a doctor.";
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) errors.date = "Choose a date.";
  else if (isNew && date < todayColombo()) errors.date = "The date cannot be in the past.";
  if (!TIME.test(startTime)) errors.startTime = "Enter a start time.";
  if (!TIME.test(endTime)) errors.endTime = "Enter an end time.";
  else if (TIME.test(startTime) && endTime <= startTime) errors.endTime = "The end time must be after the start time.";
  if (type !== "PHYSICAL" && type !== "ONLINE") errors.type = "Select the session type.";
  // BR-01: physical sessions need a room, online sessions have none.
  if (type === "PHYSICAL" && (!Number.isInteger(roomId) || roomId <= 0)) errors.roomId = "Select a room for a physical session.";
  if (!(maxPatients >= 1 && maxPatients <= 60)) errors.maxPatients = "Enter a number from 1 to 60.";
  if (!(minutesPerPatient >= 5 && minutesPerPatient <= 30)) errors.minutesPerPatient = "Enter a number from 5 to 30 minutes.";
  if (!/^\d+(\.\d{1,2})?$/.test(feeText) || fee <= 0 || fee > 100000) {
    errors.fee = "Enter a fee in LKR, more than 0 and up to 100000 (at most 2 decimals).";
  }

  return {
    errors,
    clean: { doctorId, date, startTime, endTime, type, roomId: type === "PHYSICAL" ? roomId : null, maxPatients, minutesPerPatient, fee },
  };
}

export function validateDelay(minutes) {
  const m = int(minutes);
  return m >= 1 && m <= 240 ? "" : "Enter a delay from 1 to 240 minutes.";
}