"use server";
import { saveNotice, setNoticeStatus } from "@/lib/services/managerNotices";
import { validateNotice } from "@/lib/noticeRules";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
  fieldErrors: err.fieldErrors,
});

export async function saveManagerNotice(id, values) {
  const { errors, clean } = validateNotice(values);
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  try {
    await saveNotice(id, clean);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function setManagerNoticeStatus(id, status) {
  if (status !== "PUBLISHED" && status !== "HIDDEN") return { ok: false, message: "Unknown status." };
  try {
    await setNoticeStatus(id, status);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}