import Link from "next/link";
import { listSessions } from "@/lib/services/managerSessions";
import SessionRowActions from "@/components/SessionRowActions";
import { formatDate, formatTime, formatLKR, STATUS_LABEL } from "@/lib/format";
import { todayColombo } from "@/lib/today";

export const metadata = { title: "Sessions | MediChannel" };

function SessionTable({ sessions }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Doctor</th>
            <th>Type</th>
            <th>Status</th>
            <th>Booked</th>
            <th>Fee</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id}>
              <td>
                {formatDate(s.date)}
                <br />
                {formatTime(s.startTime)} – {formatTime(s.endTime)}
              </td>
              <td>{s.doctorName}</td>
              <td>{s.type === "ONLINE" ? "Online" : `Physical, ${s.roomName}`}</td>
              <td>
                <span className="badge">{STATUS_LABEL[s.status] ?? s.status}</span>
                {s.delayMinutes > 0 && (
                  <>
                    <br />
                    <span className="muted">Delayed {s.delayMinutes} min</span>
                  </>
                )}
              </td>
              <td>{s.bookedCount} of {s.maxPatients}</td>
              <td>{formatLKR(s.fee)}</td>
              <td><SessionRowActions session={s} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function ManagerSessionsPage() {
  const sessions = await listSessions();
  const today = todayColombo();
  const upcoming = sessions.filter((s) => s.date >= today);
  const past = sessions.filter((s) => s.date < today).reverse();

  return (
    <main className="page">
      <h1>Sessions</h1>
      <p><Link className="button" href="/manager/sessions/new">Add session</Link></p>

      <section>
        <h2>Today and upcoming</h2>
        {upcoming.length === 0 ? <p>No upcoming sessions. Add one.</p> : <SessionTable sessions={upcoming} />}
      </section>

      <section>
        <h2>Past</h2>
        {past.length === 0 ? <p>No past sessions yet.</p> : <SessionTable sessions={past} />}
      </section>
    </main>
  );
}