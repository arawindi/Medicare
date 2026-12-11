// In-app notifications for the logged-in patient. Runs on the server only.
import { api } from "@/lib/api";
import { NOTIFICATIONS } from "@/lib/mock/account";

<<<<<<< Updated upstream
const USE_MOCK = process.env.USE_MOCK !== "false";
=======
const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";
>>>>>>> Stashed changes

// Mock mode: two more notifications "arrive" 1 and 2 minutes after the dev server starts,
// so the live count in the navbar has something to show.
const demo = (globalThis.__mockNotif ??= { startedAt: Date.now(), readAt: 0 });
const ARRIVING = [
  { id: 6, afterMs: 60000, type: "DELAYED", message: "Dr. Kasun Wickramasinghe’s session is delayed by 15 minutes." },
  { id: 7, afterMs: 120000, type: "CONSULTATION_STARTED", message: "Dr. Nimali Fernando has started your online consultation. Join now." },
];

function mockList() {
  const now = Date.now();
  const arrived = ARRIVING.filter((n) => now >= demo.startedAt + n.afterMs).map((n) => ({
    id: n.id,
    type: n.type,
    message: n.message,
    createdAt: new Date(demo.startedAt + n.afterMs).toISOString(),
    read: false,
  }));
  return [...NOTIFICATIONS, ...arrived].map((n) => ({
    ...n,
    read: n.read || new Date(n.createdAt).getTime() <= demo.readAt,
  }));
}

export async function listNotifications() {
  if (USE_MOCK) return mockList();
  return api("/notifications");
}

export async function getUnreadCount() {
  if (USE_MOCK) return mockList().filter((n) => !n.read).length;
  const result = await api("/notifications/unread-count");
  return result.count;
}

export async function markAllRead() {
  if (USE_MOCK) {
    demo.readAt = Date.now();
    return null;
  }
  return api("/notifications/read-all", { method: "POST" });
}
