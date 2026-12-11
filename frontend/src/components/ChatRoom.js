"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./ChatRoom.module.css";
import LiveBadge from "./LiveBadge";
import { REALTIME_MODE } from "@/lib/realtime/mode";
import { subscribe, publish, onStatus, onReconnect } from "@/lib/realtime/connection";

const LIMIT = 1000; // characters in one message

// What the simulated doctor says in demo mode.
const REPLIES = [
  "Thank you. How long does it last each time?",
  "Have you taken any medicine for it?",
  "Please rest and drink plenty of water. I will write your notes shortly.",
];

const STATUS_TEXT = { WAITING: "Waiting for the doctor", ACTIVE: "In progress", ENDED: "Ended" };
const STATUS_TONE = { WAITING: "warn", ACTIVE: "success", ENDED: undefined };

const timeOf = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Colombo" });

// RT-03: the patient's side of the online consultation chat.
export default function ChatRoom({ appointmentId, doctorName, initialStatus, initialMessages }) {
  const mock = REALTIME_MODE === "mock";
  const [messages, setMessages] = useState(initialMessages);
  const [status, setStatus] = useState(initialStatus); // WAITING, ACTIVE or ENDED
  const [link, setLink] = useState(mock ? "simulated" : "connecting");
  const [doctorTyping, setDoctorTyping] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const logRef = useRef(null);
  const formRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);
  const replyIndex = useRef(0);

  // A message can arrive twice (for example after a reconnect), so it is added only once.
  const addMessage = (m) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));

  // Real mode: listen to the consultation topic.
  useEffect(() => {
    if (mock) return undefined;
    const stopStatus = onStatus(setLink);
    const stopTopic = subscribe(`/topic/consultations/${appointmentId}`, (event) => {
      if (event.type === "MESSAGE") {
        addMessage(event.message);
        setDoctorTyping(false);
      } else if (event.type === "TYPING") {
        if (event.senderRole !== "PATIENT") {
<<<<<<< Updated upstream
          setDoctorTyping(true);
          clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setDoctorTyping(false), 3000);
=======
          setDoctorTyping(Boolean(event.typing));
          clearTimeout(typingTimer.current);
          if (event.typing) typingTimer.current = setTimeout(() => setDoctorTyping(false), 3000);
>>>>>>> Stashed changes
        }
      } else if (event.type === "STARTED") {
        setStatus("ACTIVE");
      } else if (event.type === "ENDED") {
        setStatus("ENDED");
      }
    });
    // After a reconnect, load the whole conversation again so nothing is missing.
    const stopReconnect = onReconnect(async () => {
      try {
        const res = await fetch(`/api/proxy/consultations/${appointmentId}`);
        const data = await res.json();
        setMessages(data.messages);
        setStatus(data.status);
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

  // Demo mode: the doctor starts the consultation after 15 seconds.
  useEffect(() => {
    if (!mock || status !== "WAITING") return undefined;
    const id = setTimeout(() => {
      setStatus("ACTIVE");
      addMessage({ id: `demo-start-${Date.now()}`, senderRole: "DOCTOR", text: "Hello, I am ready. How can I help you today?", sentAt: new Date().toISOString() });
    }, 15000);
    return () => clearTimeout(id);
  }, [mock, status]);

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, doctorTyping]);

  function onChange(ev) {
    setText(ev.target.value);
    // Tell the doctor we are typing, at most once every 2 seconds.
    if (!mock && status === "ACTIVE" && Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now();
<<<<<<< Updated upstream
      publish(`/app/consultations/${appointmentId}/typing`, {}).catch(() => {});
=======
      publish(`/app/consultations/${appointmentId}/typing`, { typing: true }).catch(() => {});
>>>>>>> Stashed changes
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
      setError("Write a message first.");
      return;
    }
    if (body.length > LIMIT) {
      setError(`A message can have at most ${LIMIT} characters.`);
      return;
    }
    setError("");

    if (mock) {
      addMessage({ id: `local-${Date.now()}`, senderRole: "PATIENT", text: body, sentAt: new Date().toISOString() });
      setText("");
      setDoctorTyping(true);
      setTimeout(() => {
        setDoctorTyping(false);
        addMessage({ id: `demo-${Date.now()}`, senderRole: "DOCTOR", text: REPLIES[replyIndex.current++ % REPLIES.length], sentAt: new Date().toISOString() });
      }, 2500);
      return;
    }

    try {
      // The server sends the message back to both people, and it is added to the list when it arrives.
      await publish(`/app/consultations/${appointmentId}/send`, { text: body });
      setText("");
    } catch {
      setError("You are not connected, so the message was not sent. Wait for the connection and try again.");
    }
  }

  const canWrite = status === "ACTIVE";

  return (
    <section className={styles.room} aria-label={`Consultation with ${doctorName}`}>
      <div className={styles.status}>
        <LiveBadge status={link} />
        <span className="badge" data-tone={STATUS_TONE[status]}>{STATUS_TEXT[status]}</span>
      </div>

      <ul ref={logRef} className={styles.log} role="log" aria-live="polite" aria-label="Messages">
        {messages.length === 0 && <li className={styles.empty}>No messages yet.</li>}
        {messages.map((m) => {
          const mine = m.senderRole === "PATIENT";
          return (
            <li key={m.id} className={mine ? styles.mine : styles.theirs}>
              <div className={styles.bubble}>
                <p>{m.text}</p>
                <span className={styles.meta}>{mine ? "You" : doctorName} · {timeOf(m.sentAt)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <p className={styles.typing} role="status">{doctorTyping ? `${doctorName} is typing…` : ""}</p>

      {status === "WAITING" && <p className={styles.note}>The doctor has not started the consultation yet. This page updates when it starts.</p>}
      {status === "ENDED" && <p className={styles.note}>This consultation has ended. You can read the messages above.</p>}

      <form ref={formRef} onSubmit={onSubmit} noValidate className={styles.form}>
        <textarea
          aria-label="Your message"
          rows={2}
          maxLength={LIMIT}
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
          disabled={!canWrite}
          placeholder={canWrite ? "Write a message. Enter sends, Shift + Enter adds a new line." : ""}
        />
        <p className={`${styles.counter} ${text.length > LIMIT - 100 ? styles.near : ""}`}>{text.length} / {LIMIT}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" disabled={!canWrite}>Send</button>
      </form>
    </section>
  );
}
