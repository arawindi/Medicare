"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe, onReconnect } from "@/lib/realtime/connection";

// RT-04: refreshes the page data (the unread count in the navbar and the notifications list)
// whenever a new notification arrives. It shows nothing itself, except a hidden message for screen readers.
// Real mode: listens to /user/queue/notifications. Demo mode: checks again every 30 seconds.
export default function LiveNotifications() {
  const router = useRouter();
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (REALTIME_MODE === "mock") {
      const id = setInterval(() => router.refresh(), 30000);
      return () => clearInterval(id);
    }

    const stopTopic = subscribe("/user/queue/notifications", (msg) => {
      setAnnouncement(`New notification: ${msg.message}`);
      router.refresh();
    });
    const stopReconnect = onReconnect(() => router.refresh()); // catch up on anything missed while offline
    return () => {
      stopTopic();
      stopReconnect();
    };
  }, [router]);

  return (
    <span
      role="status"
      aria-live="polite"
      style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
    >
      {announcement}
    </span>
  );
}
