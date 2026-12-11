"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLiveValue } from "@/lib/realtime/useLiveValue";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe } from "@/lib/realtime/connection";
import LiveBadge from "./LiveBadge";

export default function ManagerSessionLiveCell({ sessionId, initialNowServing, initialStatus }) {
  const router = useRouter();
  const { value, status } = useLiveValue({
    topic: `/topic/sessions/${sessionId}/queue`,
    initial: initialNowServing ?? null,
    pick: (message) => message.nowServing ?? null,
    refetch: async () => {
      const response = await fetch(`/api/proxy/sessions/${sessionId}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not reload session");
      return (await response.json()).nowServing ?? null;
    },
  });
  useEffect(() => {
    if (REALTIME_MODE === "mock") return undefined;
    const stop = subscribe(`/topic/sessions/${sessionId}/queue`, () => router.refresh());
    return stop;
  }, [sessionId, router]);
  return <span aria-live="polite">{initialStatus === "IN_PROGRESS" ? (value ?? "Not started") : "–"} <LiveBadge status={status} /></span>;
}
