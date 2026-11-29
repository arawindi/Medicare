"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormField from "./FormField";
import { validateDelay } from "@/lib/sessionRules";
import { delayManagerSession, cancelManagerSession } from "@/lib/actions/managerSessions";

// Edit, delay and cancel for one session. Cancel asks for confirmation first.
// The backend recalculates estimated times (BR-06) and notifies the affected patients.
export default function SessionRowActions({ session }) {
  const router = useRouter();
  const [mode, setMode] = useState(null); // null, "delay" or "cancel"
  const [minutes, setMinutes] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const canEdit = session.status === "SCHEDULED" || session.status === "OPEN";
  const canChange = canEdit || session.status === "IN_PROGRESS";

  async function run(action, onDone) {
    setLoading(true);
    setError("");
    try {
      const res = await action();
      if (res.ok) {
        onDone(res);
        setMode(null);
        router.refresh();
      } else {
        setError(res.message ?? "Something went wrong.");
      }
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  function applyDelay() {
    const found = validateDelay(minutes);
    if (found) {
      setError(found);
      return;
    }
    run(() => delayManagerSession(session.id, minutes), () => {
      setMessage(`Session delayed by ${minutes} minutes. Patients are being notified.`);
      setMinutes("");
    });
  }

  function confirmCancel() {
    run(() => cancelManagerSession(session.id), (res) => {
      setMessage(`Session cancelled. ${res.cancelled} appointments were cancelled and the patients are being notified.`);
    });
  }

  return (
    <div>
      {mode === null && canChange && (
        <div className="session-row">
          {canEdit && <Link href={`/manager/sessions/${session.id}/edit`}>Edit</Link>}
          <button type="button" className="secondary" onClick={() => { setMode("delay"); setError(""); }}>Delay</button>
          <button type="button" className="danger" onClick={() => { setMode("cancel"); setError(""); }}>Cancel session</button>
        </div>
      )}

      {mode === "delay" && (
        <div>
          <FormField
            label="Delay (minutes)"
            name={`delay-${session.id}`}
            type="number"
            min={1}
            max={240}
            value={minutes}
            onChange={(ev) => setMinutes(ev.target.value)}
          />
          <div className="session-row">
            <button type="button" onClick={applyDelay} disabled={loading}>{loading ? "Saving…" : "Apply delay"}</button>
            <button type="button" className="secondary" onClick={() => setMode(null)} disabled={loading}>Back</button>
          </div>
        </div>
      )}

      {mode === "cancel" && (
        <div role="alertdialog" aria-label="Confirm cancellation">
          <p>
            Cancel this session? All {session.bookedCount} booked appointments will be cancelled and the patients notified.
          </p>
          <div className="session-row">
            <button type="button" className="danger" onClick={confirmCancel} disabled={loading}>
              {loading ? "Cancelling…" : "Yes, cancel session"}
            </button>
            <button type="button" className="secondary" onClick={() => setMode(null)} disabled={loading}>Keep session</button>
          </div>
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  );
}