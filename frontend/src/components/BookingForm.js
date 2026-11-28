"use client";
import { useState } from "react";
import Link from "next/link";
import FormField from "./FormField";
import { bookAppointment } from "@/lib/actions/booking";
import { formatTime } from "@/lib/format";

export default function BookingForm({ session }) {
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(null);

  async function onSubmit(ev) {
    ev.preventDefault();
    const text = reason.trim();
    if (text.length < 5 || text.length > 500) {
      setErrors({ reason: "Enter a reason for your visit (5 to 500 characters)." });
      return;
    }
    setErrors({});
    setFormError("");
    setLoading(true);
    try {
      const res = await bookAppointment(session.id, text);
      if (res.ok) {
        setBooking(res.appointment);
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
        <h2>Booking confirmed</h2>
        <dl className="details">
          <dt>Booking reference</dt>
          <dd>{booking.bookingReference}</dd>
          <dt>Your number</dt>
          <dd>{booking.appointmentNumber}</dd>
          <dt>Estimated time</dt>
          <dd>{formatTime(booking.estimatedTime)}</dd>
          {booking.room && (
            <>
              <dt>Room</dt>
              <dd>{booking.room}</dd>
            </>
          )}
        </dl>
        <Link className="button" href="/patient/appointments">View my appointments</Link>
        <Link href="/doctors">Find another doctor</Link>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="form">
      <FormField
        label="Reason for the visit"
        name="reason"
        type="textarea"
        value={reason}
        onChange={(ev) => setReason(ev.target.value)}
        error={errors.reason}
        hint="Only you and your doctor can read this."
        maxLength={500}
      />
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" disabled={loading}>{loading ? "Booking…" : "Confirm booking"}</button>
    </form>
  );
}
