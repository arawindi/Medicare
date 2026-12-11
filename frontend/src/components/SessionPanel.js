"use client";
<<<<<<< Updated upstream
import { useState } from "react";
=======
import { useEffect, useState } from "react";
>>>>>>> Stashed changes
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startMySession, endMySession, callNext, completeMyPatient, markPatientNoShow } from "@/lib/actions/doctorSession";
import { APPOINTMENT_STATUS_LABEL } from "@/lib/format";
<<<<<<< Updated upstream

// Patient list and the doctor's controls for one session.
// RT-01 will plug in here: replace router.refresh() with live updates over WebSocket.
=======
import { useLiveValue } from "@/lib/realtime/useLiveValue";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe } from "@/lib/realtime/connection";
import LiveBadge from "./LiveBadge";

// Patient list and the doctor's controls for one session. Queue changes are observed over STOMP in live mode.
>>>>>>> Stashed changes
export default function SessionPanel({ session, patients }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
<<<<<<< Updated upstream
=======
  const { value: nowServing, status: liveStatus } = useLiveValue({
    topic: `/topic/sessions/${session.id}/queue`,
    initial: session.nowServing ?? null,
    pick: (message) => message.nowServing ?? null,
    refetch: async () => {
      const response = await fetch(`/api/proxy/sessions/${session.id}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not refresh the session queue");
      return (await response.json()).nowServing ?? null;
    },
  });

  useEffect(() => {
    if (REALTIME_MODE === "mock") return undefined;
    const stop = subscribe(`/topic/sessions/${session.id}/queue`, () => router.refresh());
    return stop;
  }, [session.id, router]);
>>>>>>> Stashed changes

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      const res = await action();
      if (res.ok) router.refresh();
      else setError(res.message);
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  const canStart = session.status === "SCHEDULED" || session.status === "OPEN";
  const running = session.status === "IN_PROGRESS";
  const online = session.type === "ONLINE";

  return (
    <section>
      <p aria-live="polite">
<<<<<<< Updated upstream
        <strong>Now serving: {session.nowServing ?? "not started"}</strong>
=======
        <strong>Now serving: {nowServing ?? "not started"}</strong> <LiveBadge status={liveStatus} />
>>>>>>> Stashed changes
      </p>

      <div className="session-row">
        {canStart && (
          <button type="button" disabled={busy} onClick={() => run(() => startMySession(session.id))}>
            Start session
          </button>
        )}
        {running && (
          <>
            <button type="button" disabled={busy} onClick={() => run(() => callNext(session.id))}>
              Call next patient
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => run(() => endMySession(session.id))}>
              End session
            </button>
          </>
        )}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <h2>Patients</h2>
      {patients.length === 0 ? (
        <p>No patients have booked this session yet.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td>{p.number}</td>
                  <td>{p.fullName}</td>
                  <td>{online ? "Online" : "Physical"}</td>
                  <td><span className="badge">{APPOINTMENT_STATUS_LABEL[p.status] ?? p.status}</span></td>
                  <td>
                    <div className="session-row">
                      {p.status === "IN_CONSULTATION" && !online && (
                        <button type="button" disabled={busy} onClick={() => run(() => completeMyPatient(session.id, p.id))}>
                          Completed
                        </button>
                      )}
                      {p.status === "IN_CONSULTATION" && online && (
                        <Link href={`/doctor/consultation/${p.id}`}>Open consultation</Link>
                      )}
                      {running && (p.status === "BOOKED" || p.status === "ARRIVED") && (
                        <button type="button" className="secondary" disabled={busy} onClick={() => run(() => markPatientNoShow(session.id, p.id))}>
                          No-show
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}