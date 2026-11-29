import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/services/catalogue";
import { bookingBlockedReason } from "@/lib/booking";
import BookingForm from "@/components/BookingForm";
import { formatDate, formatTime, formatLKR } from "@/lib/format";

export const metadata = { title: "Book a session | MediChannel" };

export default async function BookPage({ params }) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();

  const { doctor } = session;
  const blocked = bookingBlockedReason(session);

  return (
    <main className="page narrow">
      <Link href={`/sessions/${session.id}`}>← Session details</Link>
      <h1>Book a session</h1>
      <dl className="details">
        <dt>Doctor</dt>
        <dd>{doctor.fullName}, {doctor.specialisation}</dd>
        <dt>Date</dt>
        <dd>{formatDate(session.date)}</dd>
        <dt>Time</dt>
        <dd>{formatTime(session.startTime)} – {formatTime(session.endTime)}</dd>
        <dt>Type</dt>
        <dd>{session.type === "ONLINE" ? "Online consultation" : "Physical examination"}</dd>
        <dt>Fee</dt>
        <dd>{formatLKR(session.fee)}</dd>
        <dt>Numbers left</dt>
        <dd>{session.numbersLeft}</dd>
      </dl>

      {blocked ? (
        <p className="form-error" role="alert">{blocked}</p>
      ) : (
        <BookingForm session={{ id: session.id, type: session.type }} />
      )}
    </main>
  );
}
