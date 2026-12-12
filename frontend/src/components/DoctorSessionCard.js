import Link from "next/link";
import { formatDate, formatTime, STATUS_LABEL } from "@/lib/format";

// One session on the doctor's dashboard. Cancelled sessions are shown but cannot be opened.
export default function DoctorSessionCard({ session: s }) {
  const cancelled = s.status === "CANCELLED";

  return (
    <article className="card">
      <h3>{formatDate(s.date)}</h3>
      <p>
        <span className="badge">{STATUS_LABEL[s.status] ?? s.status}</span>{" "}
        <span className="badge">{s.type === "ONLINE" ? "Online" : "Physical"}</span>
      </p>
      <dl className="details">
        <dt>Time</dt>
        <dd>{formatTime(s.startTime)} – {formatTime(s.endTime)}</dd>
        {s.room && (
          <>
            <dt>Room</dt>
            <dd>{s.room}</dd>
          </>
        )}
        <dt>Patients</dt>
        <dd>{s.bookedCount} of {s.maxPatients} booked</dd>
        {s.status === "IN_PROGRESS" && (
          <>
            <dt>Now serving</dt>
            <dd>{s.nowServing ?? "Not started"}</dd>
          </>
        )}
      </dl>
      {cancelled ? (
        <p className="muted">This session was cancelled.</p>
      ) : (
        <Link className="button" href={`/doctor/sessions/${s.id}`}>
          {s.status === "COMPLETED" ? "View patient list" : "Open session"}
        </Link>
      )}
    </article>
  );
}