"use client";
import LiveBadge from "./LiveBadge";
import { useLiveValue } from "@/lib/realtime/useLiveValue";

// RT-01: the number the doctor is seeing now, updated live.
export default function LiveQueue({ sessionId, initialNowServing, myNumber }) {
  const { value: nowServing, status } = useLiveValue({
    topic: `/topic/sessions/${sessionId}/queue`,
    initial: initialNowServing,
    pick: (msg) => msg.nowServing,
    refetch: async () => {
      const res = await fetch(`/api/proxy/sessions/${sessionId}`);
      return (await res.json()).nowServing;
    },
    // Demo mode: the doctor calls the next number every 12 seconds until it is this patient's turn.
    simulate: (n) => ((n ?? 0) < myNumber ? (n ?? 0) + 1 : n),
  });

  const before = Math.max(0, myNumber - (nowServing ?? 0) - 1);
  const text =
    nowServing !== null && nowServing >= myNumber
      ? "Your number has been called."
      : `${before} ${before === 1 ? "patient" : "patients"} before you`;

  return (
    <p aria-live="polite" data-session={sessionId}>
      <strong>Now serving: {nowServing ?? "not started"}</strong> · {text} <LiveBadge status={status} />
    </p>
  );
}
