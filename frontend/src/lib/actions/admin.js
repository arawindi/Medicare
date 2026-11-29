"use server";
import { createStaffAccount, setUserActive, resetStaffPassword } from "@/lib/services/admin";
import { validateStaffAccount } from "@/lib/adminRules";

const failure = (err) => ({
  ok: false,
  message: err.status ? err.message : "Could not reach the server. Try again shortly.",
  fieldErrors: err.fieldErrors,
});

export async function createStaff(values) {
  const { errors, clean } = validateStaffAccount(values);
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  try {
    const result = await createStaffAccount(clean);
    return { ok: true, temporaryPassword: result.temporaryPassword };
  } catch (err) {
    return failure(err);
  }
}

export async function changeUserActive(id, active) {
  if (typeof active !== "boolean") return { ok: false, message: "Unknown status." };
  try {
    await setUserActive(id, active);
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function resetPassword(id) {
  try {
    const result = await resetStaffPassword(id);
    return { ok: true, temporaryPassword: result.temporaryPassword };
  } catch (err) {
    return failure(err);
  }
}