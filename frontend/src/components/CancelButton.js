"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelMyAppointment } from "@/lib/actions/appointments";

export default function CancelButton({ appointmentId }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onConfirm() {
    setLoading(true);
    setError("");
    try {
      const res = await cancelMyAppointment(appointmentId);
      if (res.ok) router.refresh();
      else setError(res.message);
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="secondary" onClick={() => setConfirming(true)}>
        Cancel appointment
      </button>
    );
  }

  return (
    <div className="confirm" role="alertdialog" aria-label="Confirm cancellation">
      <p>Cancel this appointment? It stays in your history as cancelled.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="button" className="danger" onClick={onConfirm} disabled={loading}>
        {loading ? "Cancelling…" : "Yes, cancel"}
      </button>
      <button type="button" className="secondary" onClick={() => setConfirming(false)} disabled={loading}>
        Keep appointment
      </button>
    </div>
  );
}
