"use client";
import LiveBadge from "./LiveBadge";
import { useLiveValue } from "@/lib/realtime/useLiveValue";

// RT-01: the number being served in one running session, updated live for the manager.
// Demo mode: the number moves up every 8 seconds until all booked patients are done.
export default function LiveNowServing({ sessionId, initial, bookedCount }) {
  const { value, status } = useLiveValue({
    topic: `/topic/sessions/${sessionId}/queue`,
    initial,
    pick: (msg) => msg.nowServing,
    refetch: async () => (await (await fetch(`/api/proxy/manager/sessions/${sessionId}`)).json()).nowServing,
    simulate: (n) => ((n ?? 0) < bookedCount ? (n ?? 0) + 1 : n),
    everyMs: 8000,
  });

  return (
    <>
      {value ?? "Not started"} <LiveBadge status={status} />
    </>
  );
}