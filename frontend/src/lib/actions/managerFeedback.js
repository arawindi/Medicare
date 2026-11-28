"use server";
import { setFeedbackStatus, deleteFeedback } from "@/lib/services/managerFeedback";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
});

export async function moderateFeedback(id, status) {
  if (status !== "APPROVED" && status !== "HIDDEN") return { ok: false, message: "Unknown status." };
  try {
    await setFeedbackStatus(id, status);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function removeFeedback(id) {
  try {
    await deleteFeedback(id);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}