import Link from "next/link";
import { notFound } from "next/navigation";
import { getDoctor } from "@/lib/services/catalogue";
import SessionRow from "@/components/SessionRow";
import { formatLKR } from "@/lib/format";

export default async function DoctorPage({ params }) {
  const { id } = await params;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();

  return (
    <main className="page narrow">
      <Link href="/doctors">← All doctors</Link>
      <h1>{doctor.fullName}</h1>
      <p className="muted">{doctor.specialisation} · {doctor.qualifications}</p>
      <dl className="details">
        <dt>SLMC registration</dt>
        <dd>{doctor.slmcNumber}</dd>
        <dt>Fee</dt>
        <dd>{formatLKR(doctor.fee)}</dd>
      </dl>
      <p>{doctor.bio}</p>

      <h2>Sessions</h2>
      {doctor.sessions.length ? (
        <ul className="session-list">
          {doctor.sessions.map((s) => <SessionRow key={s.id} session={s} />)}
        </ul>
      ) : (
        <p>No sessions are scheduled right now.</p>
      )}
    </main>
  );
}
