// Public hospital notices (only the ones the manager has published).
import { api } from "@/lib/api";
import { NOTICES } from "@/lib/mock/account";

const USE_MOCK = process.env.NODE_ENV !== "production" && process.env.USE_MOCK !== "false";

export async function listNotices() {
  if (USE_MOCK) return NOTICES;
  return api("/notices");
}
