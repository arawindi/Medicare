import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/services/catalogue";
import { bookingBlockedReason } from "@/lib/booking";
import NumbersLeft from "@/components/NumbersLeft";
import { formatDate, formatTime, formatLKR, STATUS_LABEL } from "@/lib/format";

export default async function SessionPage({ params }) {
  const { id } = await params;
  const session = await getSession(id);
  if (!session) notFound();

  const { doctor } = session;
  const blocked = bookingBlockedReason(session);

  return (
    <main className="page narrow">
      <Link href={`/doctors/${doctor.id}`}>← {doctor.fullName}</Link>
      <h1>Session details</h1>
      <dl className="details">
        <dt>Doctor</dt>
        <dd>{doctor.fullName}, {doctor.specialisation}</dd>
        <dt>Date</dt>
        <dd>{formatDate(session.date)}</dd>
        <dt>Time</dt>
        <dd>{formatTime(session.startTime)} – {formatTime(session.endTime)}</dd>
        <dt>Type</dt>
        <dd>{session.type === "ONLINE" ? "Online consultation" : "Physical examination"}</dd>
        {session.type === "PHYSICAL" && (
          <>
            <dt>Room</dt>
            <dd>{session.room}</dd>
          </>
        )}
        <dt>Fee</dt>
        <dd>{formatLKR(session.fee)}</dd>
        <dt>Availability</dt>
        <dd><NumbersLeft sessionId={session.id} initial={session.numbersLeft} /></dd>
        <dt>Status</dt>
        <dd>{STATUS_LABEL[session.status] ?? session.status}</dd>
      </dl>

      {blocked ? (
        <p className="muted">{blocked}</p>
      ) : (
        <Link className="button" href={`/patient/book/${session.id}`}>Book this session</Link>
      )}
    </main>
  );
}
