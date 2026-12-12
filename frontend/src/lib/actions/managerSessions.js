"use server";
import { saveSession, delaySession, cancelSession } from "@/lib/services/managerSessions";
import { validateSession, validateDelay } from "@/lib/sessionRules";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
  fieldErrors: err.fieldErrors,
});

export async function saveManagerSession(id, values) {
  const { errors, clean } = validateSession(values, { isNew: id == null });
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  try {
    await saveSession(id, clean);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function delayManagerSession(id, minutes) {
  const error = validateDelay(minutes);
  if (error) return { ok: false, message: error };
  try {
    await delaySession(id, Number(minutes));
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function cancelManagerSession(id) {
  try {
    const result = await cancelSession(id);
    return { ok: true, cancelled: result?.cancelledAppointments ?? 0 };
  } catch (err) {
    return failure(err);
  }
}