"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/lib/actions/notifications";

export default function MarkAllReadButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setLoading(true);
    setError("");
    try {
      const res = await markAllNotificationsRead();
      if (res.ok) router.refresh(); // reloads the list and the count in the navbar
      else setError(res.message);
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" className="secondary" onClick={onClick} disabled={loading}>
        {loading ? "Updating…" : "Mark all as read"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
