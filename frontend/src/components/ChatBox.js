"use client";
<<<<<<< Updated upstream
import { useState } from "react";
import { sendChatMessage } from "@/lib/actions/doctorConsultation";
import { formatDateTime } from "@/lib/format";

// Doctor-patient chat. RT-03 will plug in here: receive patient messages, typing indicator
// and connection status over WebSocket. For now only the doctor's own messages are added.
export default function ChatBox({ appointmentId, patientName, initialMessages, readOnly }) {
=======
import { useEffect, useRef, useState } from "react";
import { sendChatMessage } from "@/lib/actions/doctorConsultation";
import { formatDateTime } from "@/lib/format";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe, onStatus, publish } from "@/lib/realtime/connection";
import LiveBadge from "./LiveBadge";

export default function ChatBox({ appointmentId, patientName, initialMessages = [], readOnly }) {
>>>>>>> Stashed changes
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
<<<<<<< Updated upstream

  async function onSubmit(ev) {
    ev.preventDefault();
    const body = text.trim();
    if (!body) {
      setError("Type a message first.");
      return;
    }
    if (body.length > 1000) {
      setError("Messages can be up to 1000 characters.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const res = await sendChatMessage(appointmentId, body);
      if (res.ok) {
        setMessages((m) => [...m, res.message]);
        setText("");
      } else {
        setError(res.message);
=======
  const [patientTyping, setPatientTyping] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(REALTIME_MODE === "mock" ? "simulated" : "connecting");
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);

  const addMessage = (message) => setMessages((current) =>
    current.some((item) => String(item.id) === String(message.id)) ? current : [...current, message]
  );

  useEffect(() => {
    if (REALTIME_MODE === "mock") return undefined;
    const stopStatus = onStatus(setConnectionStatus);
    const stopTopic = subscribe(`/topic/consultations/${appointmentId}`, (event) => {
      if (event.type === "MESSAGE" && event.message) {
        addMessage(event.message);
        setPatientTyping(false);
      } else if (event.type === "TYPING" && event.senderRole === "PATIENT") {
        setPatientTyping(Boolean(event.typing));
        clearTimeout(typingTimer.current);
        if (event.typing) typingTimer.current = setTimeout(() => setPatientTyping(false), 3500);
      }
    });
    return () => {
      stopStatus();
      stopTopic();
      clearTimeout(typingTimer.current);
    };
  }, [appointmentId]);

  function onChange(value) {
    setText(value);
    if (REALTIME_MODE !== "mock" && Date.now() - lastTypingSent.current > 1500) {
      lastTypingSent.current = Date.now();
      publish(`/app/consultations/${appointmentId}/typing`, { typing: true }).catch(() => {});
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    const body = text.trim();
    if (!body) return setError("Type a message first.");
    if (body.length > 1000) return setError("Messages can be up to 1000 characters.");
    setError("");
    setSending(true);
    try {
      const result = await sendChatMessage(appointmentId, body);
      if (!result.ok) {
        setError(result.message);
      } else {
        addMessage(result.message);
        setText("");
        setPatientTyping(false);
>>>>>>> Stashed changes
      }
    } catch {
      setError("Could not reach the server. Try again shortly.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="card" aria-label="Chat">
      <h2>Chat</h2>
<<<<<<< Updated upstream
      <div style={{ maxHeight: 320, overflowY: "auto" }} aria-live="polite">
        {messages.length === 0 ? (
          <p className="muted">No messages yet.</p>
        ) : (
          <ul className="list-plain stack">
            {messages.map((m) => (
              <li key={m.id}>
                <strong>{m.sender === "DOCTOR" ? "You" : patientName}</strong>{" "}
                <span className="muted">{formatDateTime(m.sentAt)}</span>
                <p style={{ margin: 0 }}>{m.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {readOnly ? (
        <p className="muted">This consultation has ended. The chat is read-only.</p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="form">
          <label htmlFor="chat-message">Message</label>
          <textarea
            id="chat-message"
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(ev) => setText(ev.target.value)}
            aria-invalid={error ? "true" : undefined}
          />
=======
      <p><LiveBadge status={connectionStatus} /> {patientTyping ? `${patientName} is typing…` : ""}</p>
      <div style={{ maxHeight: 320, overflowY: "auto" }} aria-live="polite">
        {messages.length === 0 ? <p className="muted">No messages yet.</p> : (
          <ul className="list-plain stack">
            {messages.map((m) => {
              const senderRole = m.senderRole ?? m.sender;
              return <li key={m.id}>
                <strong>{senderRole === "DOCTOR" ? "You" : patientName}</strong>{" "}
                <span className="muted">{m.sentAt ? formatDateTime(m.sentAt) : ""}</span>
                <p style={{ margin: 0 }}>{m.text}</p>
              </li>;
            })}
          </ul>
        )}
      </div>
      {readOnly ? <p className="muted">This consultation has ended. The chat is read-only.</p> : (
        <form onSubmit={onSubmit} noValidate className="form">
          <label htmlFor="chat-message">Message</label>
          <textarea id="chat-message" rows={2} maxLength={1000} value={text}
            onChange={(event) => onChange(event.target.value)} aria-invalid={error ? "true" : undefined} />
>>>>>>> Stashed changes
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</button>
        </form>
      )}
    </section>
  );
<<<<<<< Updated upstream
}
=======
}
>>>>>>> Stashed changes
