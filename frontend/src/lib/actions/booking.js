"use server";
import { createAppointment } from "@/lib/services/appointments";

// Server action: the browser calls this like a function; it runs on the server with the login cookie.
export async function bookAppointment(sessionId, reason) {
  const text = String(reason ?? "").trim();
  if (text.length < 5 || text.length > 500) {
    return { ok: false, fieldErrors: { reason: "Enter a reason for your visit (5 to 500 characters)." } };
  }
  try {
    const appointment = await createAppointment({ sessionId, reason: text });
    return { ok: true, appointment };
  } catch (err) {
    return {
      ok: false,
      message: err.status ? err.message : "Could not reach the server. Try again shortly.",
      fieldErrors: err.fieldErrors,
    };
  }
}
