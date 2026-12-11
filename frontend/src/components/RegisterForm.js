"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
<<<<<<< Updated upstream
import { api } from "@/lib/api";
=======
>>>>>>> Stashed changes
import { validateRegister } from "@/lib/validators";

const EMPTY = {
  fullName: "", nic: "", dateOfBirth: "", gender: "",
  phone: "", email: "", address: "", password: "", confirmPassword: "",
};
const GENDERS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

export default function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (name) => (ev) => setValues((v) => ({ ...v, [name]: ev.target.value }));

  async function onSubmit(ev) {
    ev.preventDefault();
    const e = validateRegister(values);
    setErrors(e);
    setFormError("");
    if (Object.keys(e).length) return;

    // confirmPassword is only for the browser; the server never needs it
    const { confirmPassword, ...rest } = values;
    const body = Object.fromEntries(
      Object.entries(rest).map(([k, v]) => [k, k === "password" ? v : v.trim()])
    );

    setLoading(true);
    try {
<<<<<<< Updated upstream
      await api("/auth/register", { method: "POST", body });
=======
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const err = new Error(data?.message ?? "Something went wrong. Try again.");
        err.fieldErrors = data?.errors ?? data?.fieldErrors;
        throw err;
      }
>>>>>>> Stashed changes
      router.push("/login?registered=1");
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors); // { field: "message" } from the server
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <FormField label="Full name" name="fullName" autoComplete="name" value={values.fullName} onChange={set("fullName")} error={errors.fullName} />
      <FormField label="NIC" name="nic" value={values.nic} onChange={set("nic")} error={errors.nic} hint="Example: 200512345678 or 951234567V" />
      <FormField label="Date of birth" name="dateOfBirth" type="date" value={values.dateOfBirth} onChange={set("dateOfBirth")} error={errors.dateOfBirth} />
      <FormField label="Gender" name="gender" options={GENDERS} value={values.gender} onChange={set("gender")} error={errors.gender} />
      <FormField label="Phone" name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} error={errors.phone} hint="Example: 0771234567" />
      <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
      <FormField label="Address" name="address" type="textarea" autoComplete="street-address" value={values.address} onChange={set("address")} error={errors.address} />
      <FormField label="Password" name="password" type="password" autoComplete="new-password" value={values.password} onChange={set("password")} error={errors.password} hint="8+ characters with a letter, a number and a symbol" />
      <FormField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />

      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
    </form>
  );
}
