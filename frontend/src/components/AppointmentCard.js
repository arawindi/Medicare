import Link from "next/link";
import LiveQueue from "./LiveQueue";
import CancelButton from "./CancelButton";
import { ACTIVE_STATUSES, cancelBlockedReason } from "@/lib/booking";
import { formatDate, formatTime, APPOINTMENT_STATUS_LABEL, PAYMENT_LABEL, STATUS_TONE, PAYMENT_TONE } from "@/lib/format";

export default function AppointmentCard({ appointment: a }) {
  const { session } = a;
  const active = ACTIVE_STATUSES.includes(a.status);
  const cancelReason = a.status === "BOOKED" ? cancelBlockedReason(a) : null;

  return (
    <article className="card">
      <h3><Link href={`/doctors/${session.doctor.id}`}>{session.doctor.fullName}</Link></h3>
      <p className="muted">{session.doctor.specialisation}</p>
      <p>
        <span className="badge" data-tone={STATUS_TONE[a.status]}>{APPOINTMENT_STATUS_LABEL[a.status] ?? a.status}</span>{" "}
        <span className="badge" data-tone={PAYMENT_TONE[a.paymentStatus]}>{PAYMENT_LABEL[a.paymentStatus] ?? a.paymentStatus}</span>
      </p>
      <dl className="details">
        <dt>Date</dt>
        <dd>{formatDate(session.date)}</dd>
        <dt>Time</dt>
        <dd>{formatTime(session.startTime)}</dd>
        <dt>Type</dt>
        <dd>{session.type === "ONLINE" ? "Online consultation" : "Physical examination"}</dd>
        {session.room && (
          <>
            <dt>Room</dt>
            <dd>{session.room}</dd>
          </>
        )}
        <dt>Your number</dt>
        <dd>{a.appointmentNumber}</dd>
        {active && (
          <>
            <dt>Estimated time</dt>
            <dd>{formatTime(a.estimatedTime)}</dd>
          </>
        )}
        <dt>Reference</dt>
        <dd>{a.bookingReference}</dd>
      </dl>

      {active && session.status === "IN_PROGRESS" && (
        <LiveQueue sessionId={session.id} initialNowServing={session.nowServing} myNumber={a.appointmentNumber} />
      )}
      {session.type === "ONLINE" && active && (
        <Link className="button" href={`/patient/consultation/${a.id}`}>
          {a.status === "IN_CONSULTATION" ? "Join consultation" : "Open consultation room"}
        </Link>
      )}
      {a.status === "BOOKED" && !cancelReason && <CancelButton appointmentId={a.id} />}
      {cancelReason && <p className="muted">{cancelReason}</p>}
      {a.status === "COMPLETED" && (
        <Link href={`/patient/summary/${a.id}`}>View summary and prescription</Link>
      )}
    </article>
  );
}
