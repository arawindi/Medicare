"use server";
import { sendMessage, endConsultation } from "@/lib/services/doctorConsultations";

const clean = (v) => String(v ?? "").trim();

// Chat messages are limited to 1000 characters. Spring Boot checks again.
export async function sendChatMessage(appointmentId, text) {
  const body = clean(text);
  if (!body) return { ok: false, message: "Type a message first." };
  if (body.length > 1000) return { ok: false, message: "Messages can be up to 1000 characters." };
  try {
    const message = await sendMessage(appointmentId, body);
    return { ok: true, message };
  } catch (err) {
    return { ok: false, message: err.status ? err.message : "Could not reach the server. Try again shortly." };
  }
}

export async function endMyConsultation(appointmentId, summary) {
  const diagnosis = clean(summary?.diagnosis);
  const advice = clean(summary?.advice);
  const rows = Array.isArray(summary?.prescription) ? summary.prescription : [];
  const prescription = rows
    .map((r) => ({ medicine: clean(r?.medicine), dosage: clean(r?.dosage), frequency: clean(r?.frequency), duration: clean(r?.duration) }))
    .filter((r) => r.medicine || r.dosage || r.frequency || r.duration);

  const fieldErrors = {};
  if (diagnosis.length < 5 || diagnosis.length > 1000) fieldErrors.diagnosis = "Enter a diagnosis summary (5 to 1000 characters).";
  if (advice.length < 5 || advice.length > 1000) fieldErrors.advice = "Enter advice for the patient (5 to 1000 characters).";
  if (prescription.length > 20) fieldErrors.prescription = "A prescription can have up to 20 medicines.";
  else if (prescription.some((r) => !r.medicine || !r.dosage)) fieldErrors.prescription = "Each medicine needs a name and a dosage.";
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  try {
    await endConsultation(appointmentId, { diagnosis, advice, prescription });
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.status ? err.message : "Could not reach the server. Try again shortly.", fieldErrors: err.fieldErrors };
  }
}