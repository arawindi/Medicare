"use client";
import { useEffect, useState } from "react";
import { REALTIME_MODE } from "./mode";
import { subscribe, onStatus, onReconnect } from "./connection";

// A value that updates live.
// topic    the STOMP topic to listen to
// initial  the value the server rendered the page with
// pick     takes the message and returns the new value
// refetch  loads the latest value over REST (used after a reconnect, so no update is missed)
// simulate takes the current value and returns the next one (mock mode only)
export function useLiveValue({ topic, initial, pick, refetch, simulate, everyMs = 12000 }) {
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState(REALTIME_MODE === "mock" ? "simulated" : "connecting");

  useEffect(() => {
    if (REALTIME_MODE === "mock") {
      if (!simulate) return undefined;
      const id = setInterval(() => setValue((v) => simulate(v)), everyMs);
      return () => clearInterval(id);
    }

    const stopStatus = onStatus(setStatus);
    const stopTopic = subscribe(topic, (msg) => setValue(pick(msg)));
    const stopReconnect = onReconnect(async () => {
      try {
        if (refetch) setValue(await refetch());
      } catch {
        // keep the value we have
      }
    });
    return () => {
      stopStatus();
      stopTopic();
      stopReconnect();
    };
  }, [topic]); // eslint-disable-line react-hooks/exhaustive-deps

  return { value, status };
}
