"use server";
import {
  startSession,
  endSession,
  callNextPatient,
  completeAppointment,
  markNoShow,
} from "@/lib/services/doctorSessions";

async function run(action) {
  try {
    await action();
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.status ? err.message : "Could not reach the server. Try again shortly." };
  }
}

export async function startMySession(sessionId) {
  return run(() => startSession(sessionId));
}

export async function endMySession(sessionId) {
  return run(() => endSession(sessionId));
}

export async function callNext(sessionId) {
  return run(() => callNextPatient(sessionId));
}

export async function completeMyPatient(sessionId, appointmentId) {
  return run(() => completeAppointment(sessionId, appointmentId));
}

export async function markPatientNoShow(sessionId, appointmentId) {
  return run(() => markNoShow(sessionId, appointmentId));
}