"use server";
import { submitFeedback } from "@/lib/services/consultations";

export async function sendFeedback(appointmentId, rating, comment) {
  const stars = Number(rating);
  const text = String(comment ?? "").trim();
  const fieldErrors = {};
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) fieldErrors.rating = "Choose a rating from 1 to 5.";
  if (text.length > 500) fieldErrors.comment = "Keep your comment under 500 characters.";
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  try {
    const feedback = await submitFeedback({ appointmentId, rating: stars, comment: text });
    return { ok: true, feedback };
  } catch (err) {
    return {
      ok: false,
      message: err.status ? err.message : "Could not reach the server. Try again shortly.",
      fieldErrors: err.fieldErrors,
    };
  }
}
