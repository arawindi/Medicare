"use client";
import { useState } from "react";
import { sendChatMessage } from "@/lib/actions/doctorConsultation";
import { formatDateTime } from "@/lib/format";

// Doctor-patient chat. RT-03 will plug in here: receive patient messages, typing indicator
// and connection status over WebSocket. For now only the doctor's own messages are added.
export default function ChatBox({ appointmentId, patientName, initialMessages, readOnly }) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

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
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</button>
        </form>
      )}
    </section>
  );
}