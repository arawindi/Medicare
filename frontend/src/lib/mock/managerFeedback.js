// Fake patient feedback while USE_MOCK=true (kept until the dev server restarts). Fictional comments only.
// The manager sees the doctor, rating and comment, but no patient name.
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

const store = globalThis.__mockManagerFeedback ?? (globalThis.__mockManagerFeedback = {
  feedback: [
    { id: 1, doctorName: "Dr. Nimali Fernando", rating: 5, comment: "Very clear explanation and no long wait.", createdAt: daysAgo(1), status: "PENDING" },
    { id: 2, doctorName: "Dr. Kasun Rathnayake", rating: 4, comment: "Kind with my child.", createdAt: daysAgo(2), status: "APPROVED" },
    { id: 3, doctorName: "Dr. Ayesha Mendis", rating: 2, comment: "The online call started late.", createdAt: daysAgo(3), status: "PENDING" },
    { id: 4, doctorName: "Dr. Suresh Wickramasinghe", rating: 5, comment: "Helpful and polite.", createdAt: daysAgo(4), status: "APPROVED" },
    { id: 5, doctorName: "Dr. Nimali Fernando", rating: 1, comment: "Rude comment that the manager hides.", createdAt: daysAgo(6), status: "HIDDEN" },
    { id: 6, doctorName: "Dr. Kasun Rathnayake", rating: 3, comment: "Good doctor but the room was crowded.", createdAt: daysAgo(7), status: "PENDING" },
  ],
});

const httpError = (status, message) => Object.assign(new Error(message), { status });

function find(id) {
  const item = store.feedback.find((f) => String(f.id) === String(id));
  if (!item) throw httpError(404, "Feedback not found.");
  return item;
}

export function mockListFeedback() {
  return store.feedback.map((f) => ({ ...f })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function mockSetFeedbackStatus(id, status) {
  const item = find(id);
  if (item.status === status) throw httpError(409, status === "APPROVED" ? "This feedback is already approved." : "This feedback is already hidden.");
  item.status = status;
}

export function mockDeleteFeedback(id) {
  find(id);
  store.feedback = store.feedback.filter((f) => String(f.id) !== String(id));
}