"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS, validatePayment } from "@/lib/receptionRules";
import { checkInPatient, savePayment } from "@/lib/actions/managerReception";

// Reception actions for one appointment: check in (physical, BR-08) and record payment.
export default function AppointmentRowActions({ appointment }) {
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const [values, setValues] = useState({ status: appointment.paymentStatus, method: appointment.paymentMethod ?? "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const canCheckIn = appointment.status === "BOOKED" && appointment.type === "PHYSICAL";
  const canPay = appointment.status !== "CANCELLED";

  async function run(action, after) {
    setLoading(true);
    setError("");
    try {
      const res = await action();
      if (res.ok) {
        after?.();
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        setError(res.message ?? "");
      }
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  function onSavePayment() {
    const { errors: found } = validatePayment(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    run(() => savePayment(appointment.id, values), () => setPaying(false));
  }

  return (
    <div>
      {!paying && (
        <div className="session-row">
          {canCheckIn && (
            <button type="button" disabled={loading} onClick={() => run(() => checkInPatient(appointment.id))}>
              Check in
            </button>
          )}
          {canPay && (
            <button type="button" className="secondary" onClick={() => { setPaying(true); setError(""); }}>
              Payment
            </button>
          )}
        </div>
      )}

      {paying && (
        <div>
          <FormField
            label="Payment status"
            name={`pay-status-${appointment.id}`}
            value={values.status}
            onChange={(ev) => setValues({ ...values, status: ev.target.value })}
            error={errors.status}
            options={PAYMENT_STATUS_OPTIONS}
          />
          {values.status === "PAID" && (
            <FormField
              label="Paid by"
              name={`pay-method-${appointment.id}`}
              value={values.method}
              onChange={(ev) => setValues({ ...values, method: ev.target.value })}
              error={errors.method}
              options={PAYMENT_METHOD_OPTIONS}
            />
          )}
          <div className="session-row">
            <button type="button" onClick={onSavePayment} disabled={loading}>{loading ? "Saving…" : "Save payment"}</button>
            <button type="button" className="secondary" onClick={() => setPaying(false)} disabled={loading}>Back</button>
          </div>
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}