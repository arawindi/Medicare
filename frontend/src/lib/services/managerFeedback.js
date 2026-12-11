// Patient feedback moderation for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate). Only APPROVED feedback is public and counts in the averages.
//   GET    /api/manager/feedback               -> [{ id, doctorName, rating, comment, createdAt, status: "PENDING" | "APPROVED" | "HIDDEN" }]
//   POST   /api/manager/feedback/{id}/status   { status: "APPROVED" | "HIDDEN" }
//   DELETE /api/manager/feedback/{id}
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerFeedback";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function listFeedback() {
  if (!USE_MOCK) return api("/manager/feedback");
  return mock.mockListFeedback();
}

export async function setFeedbackStatus(id, status) {
  if (!USE_MOCK) return api(`/manager/feedback/${id}/status`, { method: "POST", body: { status } });
  return mock.mockSetFeedbackStatus(id, status);
}

export async function deleteFeedback(id) {
  if (!USE_MOCK) return api(`/manager/feedback/${id}`, { method: "DELETE" });
  return mock.mockDeleteFeedback(id);
}