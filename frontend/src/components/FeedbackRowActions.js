"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { moderateFeedback, removeFeedback } from "@/lib/actions/managerFeedback";

// Approve, hide or delete one feedback. Delete asks for confirmation first.
export default function FeedbackRowActions({ feedback }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function run(action) {
    setLoading(true);
    setError("");
    try {
      const res = await action();
      if (res.ok) router.refresh();
      else setError(res.message ?? "Something went wrong.");
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
      setConfirming(false);
    }
  }

  return (
    <div>
      {!confirming ? (
        <div className="session-row">
          {feedback.status !== "APPROVED" && (
            <button type="button" disabled={loading} onClick={() => run(() => moderateFeedback(feedback.id, "APPROVED"))}>
              Approve
            </button>
          )}
          {feedback.status !== "HIDDEN" && (
            <button type="button" className="secondary" disabled={loading} onClick={() => run(() => moderateFeedback(feedback.id, "HIDDEN"))}>
              Hide
            </button>
          )}
          <button type="button" className="danger" disabled={loading} onClick={() => setConfirming(true)}>Delete</button>
        </div>
      ) : (
        <div role="alertdialog" aria-label="Confirm delete">
          <p>Delete this feedback for good?</p>
          <div className="session-row">
            <button type="button" className="danger" disabled={loading} onClick={() => run(() => removeFeedback(feedback.id))}>
              {loading ? "Deleting…" : "Yes, delete"}
            </button>
            <button type="button" className="secondary" disabled={loading} onClick={() => setConfirming(false)}>Keep</button>
          </div>
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}