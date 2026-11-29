// In-app notifications for the logged-in patient. Runs on the server only.
import { api } from "@/lib/api";
import { NOTIFICATIONS } from "@/lib/mock/account";
import { mockStore } from "@/lib/mock/store";

const USE_MOCK = process.env.USE_MOCK !== "false";

const mockList = () => NOTIFICATIONS.map((n) => ({ ...n, read: n.read || mockStore.notificationsRead }));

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
    mockStore.notificationsRead = true;
    return null;
  }
  return api("/notifications/read-all", { method: "POST" });
}
