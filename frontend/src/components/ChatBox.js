"use client";
import { useEffect, useRef, useState } from "react";
import LiveBadge from "./LiveBadge";
import styles from "./ChatRoom.module.css";
import { sendChatMessage } from "@/lib/actions/doctorConsultation";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe, publish, onStatus, onReconnect } from "@/lib/realtime/connection";
import { formatDateTime } from "@/lib/format";

const LIMIT = 1000; // characters in one message

// RT-03: the doctor's side of the online consultation chat.
// Demo mode (default): messages are saved through a server action and no live updates arrive.
// Real mode (NEXT_PUBLIC_REALTIME=stomp): messages, the typing indicator and the end of the consultation
// travel over the same WebSocket topics as the patient's ChatRoom.
export default function ChatBox({ appointmentId, patientName, initialMessages, readOnly }) {
  const mock = REALTIME_MODE === "mock";
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [link, setLink] = useState(mock ? "simulated" : "connecting");
  const [patientTyping, setPatientTyping] = useState(false);
  const [ended, setEnded] = useState(false);

  const logRef = useRef(null);
  const formRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);

  const locked = readOnly || ended;

  // A message can arrive twice (for example after a reconnect), so it is added only once.
  const addMessage = (m) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));

  // Real mode: listen to the consultation topic.
  useEffect(() => {
    if (mock) return undefined;
    const stopStatus = onStatus(setLink);
    const stopTopic = subscribe(`/topic/consultations/${appointmentId}`, (event) => {
      if (event.type === "MESSAGE") {
        addMessage(event.message);
        setPatientTyping(false);
      } else if (event.type === "TYPING") {
        if (event.senderRole !== "DOCTOR") {
          setPatientTyping(true);
          clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setPatientTyping(false), 3000);
        }
      } else if (event.type === "ENDED") {
        setEnded(true);
      }
    });
    // After a reconnect, load the whole conversation again so nothing is missing.
    const stopReconnect = onReconnect(async () => {
      try {
        const res = await fetch(`/api/proxy/doctor/consultations/${appointmentId}`);
        const data = await res.json();
        setMessages(data.messages);
        setEnded(data.ended);
      } catch {
        // keep what we have
      }
    });
    return () => {
      stopStatus();
      stopTopic();
      stopReconnect();
      clearTimeout(typingTimer.current);
    };
  }, [appointmentId, mock]);

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, patientTyping]);

  function onChange(ev) {
    setText(ev.target.value);
    // Tell the patient we are typing, at most once every 2 seconds.
    if (!mock && !locked && Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now();
      publish(`/app/consultations/${appointmentId}/typing`, {}).catch(() => {});
    }
  }

  function onKeyDown(ev) {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    const body = text.trim();
    if (!body) {
      setError("Type a message first.");
      return;
    }
    if (body.length > LIMIT) {
      setError(`A message can have at most ${LIMIT} characters.`);
      return;
    }
    setError("");
    setSending(true);
    try {
      if (mock) {
        const res = await sendChatMessage(appointmentId, body);
        if (res.ok) {
          addMessage(res.message);
          setText("");
        } else {
          setError(res.message);
        }
      } else {
        // The server sends the message back to both people, and it is added to the list when it arrives.
        await publish(`/app/consultations/${appointmentId}/send`, { text: body });
        setText("");
      }
    } catch {
      setError(mock ? "Could not reach the server. Try again shortly." : "You are not connected, so the message was not sent. Wait for the connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-label="Chat">
      <h2>Chat</h2>
      <div className={styles.room}>
        <div className={styles.status}>
          <LiveBadge status={link} />
          <span className="badge" data-tone={locked ? undefined : "success"}>{locked ? "Ended" : "In progress"}</span>
        </div>

        <ul ref={logRef} className={styles.log} role="log" aria-live="polite" aria-label="Messages">
          {messages.length === 0 && <li className={styles.empty}>No messages yet.</li>}
          {messages.map((m) => {
            const mine = m.senderRole === "DOCTOR";
            return (
              <li key={m.id} className={mine ? styles.mine : styles.theirs}>
                <div className={styles.bubble}>
                  <p>{m.text}</p>
                  <span className={styles.meta}>{mine ? "You" : patientName} · {formatDateTime(m.sentAt)}</span>
                </div>
              </li>
            );
          })}
        </ul>

        <p className={styles.typing} role="status">{patientTyping ? `${patientName} is typing…` : ""}</p>

        {locked && <p className={styles.note}>This consultation has ended. The chat is read-only.</p>}

        {!locked && (
          <form ref={formRef} onSubmit={onSubmit} noValidate className={styles.form}>
            <textarea
              aria-label="Your message"
              rows={2}
              maxLength={LIMIT}
              value={text}
              onChange={onChange}
              onKeyDown={onKeyDown}
              placeholder="Write a message. Enter sends, Shift + Enter adds a new line."
            />
            <p className={`${styles.counter} ${text.length > LIMIT - 100 ? styles.near : ""}`}>{text.length} / {LIMIT}</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</button>
          </form>
        )}
      </div>
    </section>
  );
}