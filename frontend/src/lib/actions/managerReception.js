"use server";
import { checkInAppointment, recordPayment, bookWalkIn } from "@/lib/services/managerReception";
import { validatePayment, validateWalkIn } from "@/lib/receptionRules";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
  fieldErrors: err.fieldErrors,
});

export async function checkInPatient(appointmentId) {
  try {
    await checkInAppointment(appointmentId);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function savePayment(appointmentId, values) {
  const { errors, clean } = validatePayment(values);
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  try {
    await recordPayment(appointmentId, clean);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function bookWalkInPatient(values) {
  const { errors, clean } = validateWalkIn(values);
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  try {
    const booking = await bookWalkIn(clean);
    return { ok: true, booking };
  } catch (err) {
    return failure(err);
  }
}