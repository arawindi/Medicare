import Link from "next/link";
import SessionRow from "./SessionRow";
import { formatLKR, initials } from "@/lib/format";

export default function DoctorCard({ doctor }) {
  const shown = doctor.sessions.slice(0, 3);
  return (
    <article className="card interactive">
      <div className="card-head">
        <span className="avatar" aria-hidden="true">{initials(doctor.fullName)}</span>
        <div>
          <h2><Link href={`/doctors/${doctor.id}`}>{doctor.fullName}</Link></h2>
          <p className="muted">{doctor.specialisation}</p>
        </div>
      </div>
      <p className="muted">{doctor.qualifications}</p>
      <p>Channelling fee from <strong>{formatLKR(doctor.fee)}</strong></p>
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
