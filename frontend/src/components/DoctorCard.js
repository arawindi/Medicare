import Link from "next/link";
import SessionRow from "./SessionRow";
import { formatLKR } from "@/lib/format";

export default function DoctorCard({ doctor }) {
  const shown = doctor.sessions.slice(0, 3);
  return (
    <article className="card">
      <h2><Link href={`/doctors/${doctor.id}`}>{doctor.fullName}</Link></h2>
      <p className="muted">{doctor.specialisation} · {doctor.qualifications}</p>
      <p>Channelling fee from {formatLKR(doctor.fee)}</p>
      {shown.length ? (
        <ul className="session-list">
          {shown.map((s) => <SessionRow key={s.id} session={s} />)}
        </ul>
      ) : (
        <p className="muted">No sessions to show.</p>
      )}
      {doctor.sessions.length > shown.length && (
        <Link href={`/doctors/${doctor.id}`}>See all {doctor.sessions.length} sessions</Link>
      )}
    </article>
  );
}
