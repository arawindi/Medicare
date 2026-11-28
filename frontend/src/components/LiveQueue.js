"use client";

// RT-01 will plug in here: subscribe to this session's "now serving" updates and replace `nowServing`.
export default function LiveQueue({ sessionId, initialNowServing, myNumber }) {
  const nowServing = initialNowServing;
  const before = Math.max(0, myNumber - (nowServing ?? 0) - 1);

  let text;
  if (nowServing !== null && nowServing >= myNumber) {
    text = "Your number has been called.";
  } else {
    text = `${before} ${before === 1 ? "patient" : "patients"} before you`;
  }

  return (
    <p aria-live="polite" data-session={sessionId}>
      <strong>Now serving: {nowServing ?? "not started"}</strong> · {text}
    </p>
  );
}
