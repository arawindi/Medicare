"use client";
import { useState } from "react";
<<<<<<< Updated upstream
=======
import { useRouter } from "next/navigation";
>>>>>>> Stashed changes
import FormField from "./FormField";
import { changeMyPassword } from "@/lib/actions/account";
import { validatePasswordChange } from "@/lib/validators";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

// Works for every role, so the staff pages can reuse it too.
<<<<<<< Updated upstream
export default function ChangePasswordForm() {
=======
export default function ChangePasswordForm({ redirectTo = null }) {
  const router = useRouter();
>>>>>>> Stashed changes
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (name) => (ev) => setValues((v) => ({ ...v, [name]: ev.target.value }));

  async function onSubmit(ev) {
    ev.preventDefault();
    const e = validatePasswordChange(values);
    setErrors(e);
    setFormError("");
    setDone(false);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      const res = await changeMyPassword(values);
      if (res.ok) {
        setValues(EMPTY);
        setDone(true);
<<<<<<< Updated upstream
=======
        if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
          router.replace(redirectTo);
        }
>>>>>>> Stashed changes
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.message ?? "");
      }
    } catch {
      setFormError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <FormField label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={values.currentPassword} onChange={set("currentPassword")} error={errors.currentPassword} />
      <FormField label="New password" name="newPassword" type="password" autoComplete="new-password" value={values.newPassword} onChange={set("newPassword")} error={errors.newPassword} hint="8+ characters with a letter, a number and a symbol" />
      <FormField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />
      {formError && <p className="form-error" role="alert">{formError}</p>}
      {done && <p className="notice" role="status">Password changed.</p>}
      <button type="submit" disabled={loading}>{loading ? "Changing…" : "Change password"}</button>
    </form>
  );
}
