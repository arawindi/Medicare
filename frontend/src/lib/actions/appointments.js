"use server";
import { cancelAppointment } from "@/lib/services/appointments";

export async function cancelMyAppointment(appointmentId) {
  try {
    await cancelAppointment(appointmentId);
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.status ? err.message : "Could not reach the server. Try again shortly." };
  }
}
