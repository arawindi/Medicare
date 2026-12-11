"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { validateDoctorProfile } from "@/lib/doctorProfile";
import { saveDoctorProfile } from "@/lib/actions/managerDoctors";

// Add or edit a doctor profile. Pass `doctor` to edit, nothing to add.
<<<<<<< Updated upstream
export default function DoctorProfileForm({ doctor, specialisations }) {
  const router = useRouter();
  const [values, setValues] = useState({
=======
export default function DoctorProfileForm({ doctor, specialisations, availableAccounts = [] }) {
  const router = useRouter();
  const [values, setValues] = useState({
    userId: "",
>>>>>>> Stashed changes
    fullName: doctor?.fullName ?? "",
    slmcNumber: doctor?.slmcNumber ?? "",
    specialisationId: doctor ? String(doctor.specialisationId) : "",
    qualifications: doctor?.qualifications ?? "",
    fee: doctor ? String(doctor.fee) : "",
    bio: doctor?.bio ?? "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });

  async function onSubmit(ev) {
    ev.preventDefault();
    const { errors: found } = validateDoctorProfile(values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await saveDoctorProfile(doctor?.id ?? null, values);
      if (res.ok) {
        router.push("/manager/doctors");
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

  return (
    <form onSubmit={onSubmit} noValidate className="form">
<<<<<<< Updated upstream
=======
      {!doctor && <FormField
        label="Doctor login account"
        name="userId"
        value={values.userId}
        onChange={setValue("userId")}
        error={errors.userId}
        options={availableAccounts.map((account) => ({ value: String(account.id), label: `${account.fullName} (account #${account.id})` }))}
        hint="Create the DOCTOR login account from the ADMIN area first."
      />}
>>>>>>> Stashed changes
      <FormField label="Full name" name="fullName" value={values.fullName} onChange={setValue("fullName")} error={errors.fullName} maxLength={100} />
      <FormField
        label="SLMC registration number"
        name="slmcNumber"
        value={values.slmcNumber}
        onChange={setValue("slmcNumber")}
        error={errors.slmcNumber}
        maxLength={10}
      />
      <FormField
        label="Specialisation"
        name="specialisationId"
        value={values.specialisationId}
        onChange={setValue("specialisationId")}
        error={errors.specialisationId}
        options={specialisations.map((s) => ({ value: String(s.id), label: s.name }))}
      />
      <FormField
        label="Qualifications"
        name="qualifications"
        value={values.qualifications}
        onChange={setValue("qualifications")}
        error={errors.qualifications}
        maxLength={200}
      />
      <FormField
        label="Channelling fee (LKR)"
        name="fee"
        type="text"
        inputMode="decimal"
        value={values.fee}
        onChange={setValue("fee")}
        error={errors.fee}
        hint="For example 3500 or 3500.50"
      />
      <FormField label="Bio (optional)" name="bio" type="textarea" value={values.bio} onChange={setValue("bio")} error={errors.bio} maxLength={1000} />

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <button type="submit" disabled={loading}>{loading ? "Saving…" : "Save doctor"}</button>
      <Link href="/manager/doctors">Cancel</Link>
    </form>
  );
}