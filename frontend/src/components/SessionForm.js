"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { SESSION_TYPE_OPTIONS, validateSession } from "@/lib/sessionRules";
import { saveManagerSession } from "@/lib/actions/managerSessions";

// Create or edit a session. Pass `session` to edit. The room field shows only for physical sessions (BR-01).
export default function SessionForm({ session, doctors, rooms }) {
  const router = useRouter();
  const [values, setValues] = useState({
    doctorId: session ? String(session.doctorId) : "",
    date: session?.date ?? "",
    startTime: session?.startTime ?? "",
    endTime: session?.endTime ?? "",
    type: session?.type ?? "",
    roomId: session?.roomId ? String(session.roomId) : "",
    maxPatients: session ? String(session.maxPatients) : "",
    minutesPerPatient: session ? String(session.minutesPerPatient) : "",
    fee: session ? String(session.fee) : "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });
  const setType = (ev) =>
    setValues({ ...values, type: ev.target.value, roomId: ev.target.value === "PHYSICAL" ? values.roomId : "" });

  async function onSubmit(ev) {
    ev.preventDefault();
    const { errors: found } = validateSession(values, { isNew: !session });
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await saveManagerSession(session?.id ?? null, values);
      if (res.ok) {
        router.push("/manager/sessions");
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
      <FormField
        label="Doctor"
        name="doctorId"
        value={values.doctorId}
        onChange={setValue("doctorId")}
        error={errors.doctorId}
        options={doctors.map((d) => ({ value: String(d.id), label: `${d.fullName} (${d.specialisationName})` }))}
      />
      <FormField label="Date" name="date" type="date" value={values.date} onChange={setValue("date")} error={errors.date} />
      <FormField label="Start time" name="startTime" type="time" value={values.startTime} onChange={setValue("startTime")} error={errors.startTime} />
      <FormField label="End time" name="endTime" type="time" value={values.endTime} onChange={setValue("endTime")} error={errors.endTime} />
      <FormField label="Session type" name="type" value={values.type} onChange={setType} error={errors.type} options={SESSION_TYPE_OPTIONS} />
      {values.type === "PHYSICAL" && (
        <FormField
          label="Room"
          name="roomId"
          value={values.roomId}
          onChange={setValue("roomId")}
          error={errors.roomId}
          options={rooms.map((r) => ({ value: String(r.id), label: r.name }))}
        />
      )}
      <FormField
        label="Maximum patients"
        name="maxPatients"
        type="number"
        min={1}
        max={60}
        value={values.maxPatients}
        onChange={setValue("maxPatients")}
        error={errors.maxPatients}
        hint="1 to 60"
      />
      <FormField
        label="Minutes per patient"
        name="minutesPerPatient"
        type="number"
        min={5}
        max={30}
        value={values.minutesPerPatient}
        onChange={setValue("minutesPerPatient")}
        error={errors.minutesPerPatient}
        hint="5 to 30"
      />
      <FormField
        label="Channelling fee (LKR)"
        name="fee"
        inputMode="decimal"
        value={values.fee}
        onChange={setValue("fee")}
        error={errors.fee}
        hint="For example 3500 or 3500.50"
      />

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <button type="submit" disabled={loading}>{loading ? "Saving…" : "Save session"}</button>
      <Link href="/manager/sessions">Cancel</Link>
    </form>
  );
}