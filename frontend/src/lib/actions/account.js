"use server";
import { updateProfile, changePassword } from "@/lib/services/profile";
import { validateProfile, validatePasswordChange } from "@/lib/validators";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
  fieldErrors: err.fieldErrors,
});

export async function saveProfile(values) {
  const v = {
    fullName: String(values?.fullName ?? "").trim(),
    phone: String(values?.phone ?? "").trim(),
    email: String(values?.email ?? "").trim(),
    address: String(values?.address ?? "").trim(),
  };
  const fieldErrors = validateProfile(v);
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };
  try {
    return { ok: true, profile: await updateProfile(v) };
  } catch (err) {
    return failure(err);
  }
}

export async function changeMyPassword(values) {
  const v = {
    currentPassword: String(values?.currentPassword ?? ""),
    newPassword: String(values?.newPassword ?? ""),
    confirmPassword: String(values?.confirmPassword ?? ""),
  };
  const fieldErrors = validatePasswordChange(v);
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };
  try {
    await changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword });
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}
