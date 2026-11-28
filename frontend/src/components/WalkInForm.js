"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { validateWalkIn } from "@/lib/receptionRules";
import { bookWalkInPatient } from "@/lib/actions/managerReception";
import { formatTime } from "@/lib/format";

const blank = { sessionId: "", fullName: "", phone: "", nic: "" };

// Book a walk-in patient into one of today's physical sessions. No reason for visit is entered here.
export default function WalkInForm({ sessions }) {
  const router = useRouter();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(null);

  const setValue = (name) => (ev) => setValues({ ...values, [name]: ev.target.value });

  async function onSubmit(ev) {
    ev.preventDefault();
    const { errors: found } = validateWalkIn(values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await bookWalkInPatient(values);
      if (res.ok) {
        setBooking(res.booking);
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

  if (booking) {
    return (
      <section className="card" aria-live="polite">
        <h2>Booked</h2>
        <dl className="details">
          <dt>Patient</dt>
          <dd>{booking.patientName}</dd>
          <dt>Appointment number</dt>
          <dd>{booking.number}</dd>
          <dt>Booking reference</dt>
          <dd>{booking.reference}</dd>
          <dt>Estimated time</dt>
          <dd>{formatTime(booking.estimatedTime)}</dd>
          <dt>Doctor</dt>
          <dd>{booking.doctorName}</dd>
          {booking.roomName && (
            <>
              <dt>Room</dt>
              <dd>{booking.roomName}</dd>
            </>
          )}
        </dl>
        <button type="button" onClick={() => setBooking(null)}>Book another patient</button>
        <Link href="/manager/reception">Back to reception</Link>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <FormField
        label="Session"
        name="sessionId"
        value={values.sessionId}
        onChange={setValue("sessionId")}
        error={errors.sessionId}
        options={sessions.map((s) => ({
          value: String(s.id),
          label: `${s.doctorName}, ${formatTime(s.startTime)}, ${s.roomName} (${s.numbersLeft} numbers left)`,
        }))}
      />
      <FormField label="Patient's full name" name="fullName" value={values.fullName} onChange={setValue("fullName")} error={errors.fullName} maxLength={100} />
      <FormField label="Phone" name="phone" type="tel" value={values.phone} onChange={setValue("phone")} error={errors.phone} hint="For example 0712345678" maxLength={10} />
      <FormField label="NIC" name="nic" value={values.nic} onChange={setValue("nic")} error={errors.nic} maxLength={12} />

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <button type="submit" disabled={loading}>{loading ? "Booking…" : "Book walk-in patient"}</button>
      <Link href="/manager/reception">Cancel</Link>
    </form>
  );
}