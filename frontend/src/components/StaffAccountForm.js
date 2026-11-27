"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import TemporaryPasswordCard from "./TemporaryPasswordCard";
import { STAFF_ROLE_OPTIONS, validateStaffAccount } from "@/lib/adminRules";
import { createStaff } from "@/lib/actions/admin";

const blank = { fullName: "", email: "", role: "" };

// Create a DOCTOR or MANAGER account. The server returns a temporary password that is shown once.
export default function StaffAccountForm() {
  const router = useRouter();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null); // { email, password }

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });

  async function onSubmit(ev) {
    ev.preventDefault();
    const { errors: found } = validateStaffAccount(values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await createStaff(values);
      if (res.ok) {
        setCreated({ email: values.email.trim().toLowerCase(), password: res.temporaryPassword });
        setValues(blank);
        router.refresh();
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

  if (created) {
    return (
      <section>
        <h2>Account created</h2>
        <p>The account for {created.email} is ready.</p>
        <TemporaryPasswordCard password={created.password}>
          <button type="button" onClick={() => setCreated(null)}>Create another account</button>
          <Link href="/admin/users">Back to users</Link>
        </TemporaryPasswordCard>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <FormField label="Full name" name="fullName" value={values.fullName} onChange={setValue("fullName")} error={errors.fullName} maxLength={100} />
      <FormField label="Email" name="email" type="email" value={values.email} onChange={setValue("email")} error={errors.email} maxLength={254} />
      <FormField label="Role" name="role" value={values.role} onChange={setValue("role")} error={errors.role} options={STAFF_ROLE_OPTIONS} />

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <button type="submit" disabled={loading}>{loading ? "Creating…" : "Create account"}</button>
      <Link href="/admin/users">Cancel</Link>
    </form>
  );
}