import Link from "next/link";
import { notFound } from "next/navigation";
import { getMySession } from "@/lib/services/doctorSessions";
import SessionPanel from "@/components/SessionPanel";
import { formatDate, formatTime, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Session | MediChannel" };

export default async function DoctorSessionPage({ params }) {
  const { id } = await params;
  const data = await getMySession(id);
  if (!data) notFound();
  const { session, patients } = data;

  return (
    <main className="page">
      <p><Link href="/doctor/dashboard">← My sessions</Link></p>
      <h1>{formatDate(session.date)}, {formatTime(session.startTime)}</h1>
      <p>
        <span className="badge">{STATUS_LABEL[session.status] ?? session.status}</span>{" "}
        <span className="badge">{session.type === "ONLINE" ? "Online" : "Physical"}</span>
        {session.room && <> <span className="badge">{session.room}</span></>}
      </p>

      {session.status === "CANCELLED" ? (
        <p>This session was cancelled.</p>
      ) : (
        <SessionPanel session={session} patients={patients} />
      )}
    </main>
  );
}