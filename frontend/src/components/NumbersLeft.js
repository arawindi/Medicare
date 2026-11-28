"use client";
import LiveBadge from "./LiveBadge";
import { useLiveValue } from "@/lib/realtime/useLiveValue";

// RT-02: how many numbers are left in a session, updated live when someone books or cancels.
export default function NumbersLeft({ sessionId, initial }) {
  const { value: left, status } = useLiveValue({
    topic: `/topic/sessions/${sessionId}/availability`,
    initial,
    pick: (msg) => msg.numbersLeft,
    refetch: async () => {
      const res = await fetch(`/api/proxy/sessions/${sessionId}`);
      return (await res.json()).numbersLeft;
    },
    // Demo mode: someone books a number every 20 seconds.
    simulate: (n) => Math.max(0, n - 1),
    everyMs: 20000,
  });

  return (
    <span aria-live="polite" data-session={sessionId}>
      {left > 0 ? `${left} numbers left` : "Fully booked"} <LiveBadge status={status} />
    </span>
  );
}
