"use client";
import { useState } from "react";
import FormField from "./FormField";
import { saveProfile } from "@/lib/actions/account";
import { validateProfile } from "@/lib/validators";
import { formatDate, GENDER_LABEL } from "@/lib/format";

export default function ProfileForm({ profile }) {
  const [values, setValues] = useState({
    fullName: profile.fullName, phone: profile.phone, email: profile.email, address: profile.address,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (name) => (ev) => {
    setValues((v) => ({ ...v, [name]: ev.target.value }));
    setSaved(false);
  };

  async function onSubmit(ev) {
    ev.preventDefault();
    const e = validateProfile(values);
    setErrors(e);
    setFormError("");
    setSaved(false);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      const res = await saveProfile(values);
      if (res.ok) {
        setSaved(true);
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
    <>
      <dl className="details">
        <dt>NIC</dt>
        <dd>{profile.nic}</dd>
        <dt>Date of birth</dt>
        <dd>{formatDate(profile.dateOfBirth)}</dd>
        <dt>Gender</dt>
        <dd>{GENDER_LABEL[profile.gender] ?? profile.gender}</dd>
      </dl>
      <p className="muted">NIC, date of birth and gender cannot be changed here. Contact the hospital if they are wrong.</p>

      <form onSubmit={onSubmit} noValidate className="form">
        <FormField label="Full name" name="fullName" autoComplete="name" value={values.fullName} onChange={set("fullName")} error={errors.fullName} />
        <FormField label="Phone" name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} error={errors.phone} hint="Example: 0771234567" />
        <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
        <FormField label="Address" name="address" type="textarea" autoComplete="street-address" value={values.address} onChange={set("address")} error={errors.address} />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {saved && <p className="notice" role="status">Profile updated.</p>}
        <button type="submit" disabled={loading}>{loading ? "Saving…" : "Save changes"}</button>
      </form>
    </>
  );
}
