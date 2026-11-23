import { listMySessions } from "@/lib/services/doctorSessions";
import DoctorSessionCard from "@/components/DoctorSessionCard";
import { todayColombo } from "@/lib/today";

export const metadata = { title: "My sessions | MediChannel" };

const when = (s) => `${s.date}T${s.startTime}`;

function Section({ title, sessions, emptyText }) {
  return (
    <section>
      <h2>{title}</h2>
      {sessions.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <div className="grid">
          {sessions.map((s) => <DoctorSessionCard key={s.id} session={s} />)}
        </div>
      )}
    </section>
  );
}

export default async function DoctorDashboardPage() {
  const sessions = await listMySessions();
  const today = todayColombo();

  const todays = sessions.filter((s) => s.date === today).sort((a, b) => when(a).localeCompare(when(b)));
  const upcoming = sessions.filter((s) => s.date > today).sort((a, b) => when(a).localeCompare(when(b)));
  const past = sessions.filter((s) => s.date < today).sort((a, b) => when(b).localeCompare(when(a)));

  return (
    <main className="page">
      <h1>My sessions</h1>

      {sessions.length === 0 ? (
        <p>You have no sessions yet. The channelling centre manager creates sessions for you.</p>
      ) : (
        <>
          <Section title="Today" sessions={todays} emptyText="You have no sessions today." />
          <Section title="Upcoming" sessions={upcoming} emptyText="No upcoming sessions." />
          <Section title="Past" sessions={past} emptyText="No past sessions yet." />
        </>
      )}
    </main>
  );
}