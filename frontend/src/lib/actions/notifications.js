"use server";
import { markAllRead } from "@/lib/services/notifications";

export async function markAllNotificationsRead() {
  try {
    await markAllRead();
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.status ? err.message : "Could not reach the server. Try again shortly." };
  }
}
