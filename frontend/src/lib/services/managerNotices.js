// Hospital notices for the manager. Runs on the server only.
// USE_MOCK=true (default) fakes the backend; USE_MOCK=false calls Spring Boot.
// Assumed endpoints (confirm with the backend teammate). The public Notices page shows only PUBLISHED notices.
//   GET  /api/manager/notices              -> [{ id, title, message, status: "PUBLISHED" | "HIDDEN", publishedAt }]
//   POST /api/manager/notices              { title, message }
//   PUT  /api/manager/notices/{id}         { title, message }
//   POST /api/manager/notices/{id}/status  { status }
import { api } from "@/lib/api";
import * as mock from "@/lib/mock/managerNotices";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

export async function listNotices() {
  if (!USE_MOCK) return api("/manager/notices");
  return mock.mockListNotices();
}

export async function saveNotice(id, values) {
  if (!USE_MOCK) {
    return id == null
      ? api("/manager/notices", { method: "POST", body: values })
      : api(`/manager/notices/${id}`, { method: "PUT", body: values });
  }
  return mock.mockSaveNotice(id, values);
}

export async function setNoticeStatus(id, status) {
  if (!USE_MOCK) return api(`/manager/notices/${id}/status`, { method: "POST", body: { status } });
  return mock.mockSetNoticeStatus(id, status);
}