"use client";

// RT-02 will plug in here: subscribe to this session's live updates and replace `left`.
export default function NumbersLeft({ sessionId, initial }) {
  const left = initial;
  return (
    <span aria-live="polite" data-session={sessionId}>
      {left > 0 ? `${left} numbers left` : "Fully booked"}
    </span>
  );
}
