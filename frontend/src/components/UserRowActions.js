"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import TemporaryPasswordCard from "./TemporaryPasswordCard";
import { changeUserActive, resetPassword } from "@/lib/actions/admin";

// Activate, deactivate and reset the password of one user.
// You cannot deactivate your own account, and only doctor and manager passwords are reset here.
export default function UserRowActions({ user }) {
  const router = useRouter();
  const [mode, setMode] = useState(null); // null, "deactivate" or "reset"
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isStaff = user.role === "DOCTOR" || user.role === "MANAGER";

  async function run(action, after) {
    setLoading(true);
    setError("");
    try {
      const res = await action();
      if (res.ok) {
        after?.(res);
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

  return (
    <div>
      {mode === null && (
        <div className="session-row">
          {user.isSelf && <span className="muted">This is you</span>}
          {!user.isSelf && user.active && (
            <button type="button" className="danger" onClick={() => { setMode("deactivate"); setError(""); }}>Deactivate</button>
          )}
          {!user.isSelf && !user.active && (
            <button type="button" disabled={loading} onClick={() => run(() => changeUserActive(user.id, true))}>Activate</button>
          )}
          {isStaff && (
            <button type="button" className="secondary" onClick={() => { setMode("reset"); setError(""); }}>Reset password</button>
          )}
        </div>
      )}

      {mode === "deactivate" && (
        <div role="alertdialog" aria-label="Confirm deactivation">
          <p>Deactivate {user.fullName}? They will not be able to log in.</p>
          <div className="session-row">
            <button type="button" className="danger" disabled={loading} onClick={() => run(() => changeUserActive(user.id, false))}>
              {loading ? "Saving…" : "Yes, deactivate"}
            </button>
            <button type="button" className="secondary" disabled={loading} onClick={() => setMode(null)}>Back</button>
          </div>
        </div>
      )}

      {mode === "reset" && (
        <div role="alertdialog" aria-label="Confirm password reset">
          <p>Reset the password of {user.fullName}? Their current password stops working.</p>
          <div className="session-row">
            <button type="button" className="danger" disabled={loading} onClick={() => run(() => resetPassword(user.id), (res) => setPassword(res.temporaryPassword))}>
              {loading ? "Resetting…" : "Yes, reset"}
            </button>
            <button type="button" className="secondary" disabled={loading} onClick={() => setMode(null)}>Back</button>
          </div>
        </div>
      )}

      {password && (
        <TemporaryPasswordCard password={password}>
          <button type="button" onClick={() => setPassword("")}>I have copied it</button>
        </TemporaryPasswordCard>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}