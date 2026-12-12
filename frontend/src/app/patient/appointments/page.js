import Link from "next/link";
import { listMyAppointments } from "@/lib/services/appointments";
import AppointmentCard from "@/components/AppointmentCard";
import { ACTIVE_STATUSES } from "@/lib/booking";

export const metadata = { title: "My appointments | MediChannel" };

const when = (a) => `${a.session.date}T${a.session.startTime}`;

export default async function AppointmentsPage() {
  const appointments = await listMyAppointments();
  const upcoming = appointments.filter((a) => ACTIVE_STATUSES.includes(a.status)).sort((x, y) => when(x).localeCompare(when(y)));
  const past = appointments.filter((a) => !ACTIVE_STATUSES.includes(a.status)).sort((x, y) => when(y).localeCompare(when(x)));

  return (
    <main className="page">
      <h1>My appointments</h1>

      <section>
        <h2>Upcoming</h2>
        {upcoming.length === 0 ? (
          <p>You have no upcoming appointments. <Link href="/doctors">Find a doctor</Link></p>
        ) : (
          <div className="grid">
            {upcoming.map((a) => <AppointmentCard key={a.id} appointment={a} />)}
          </div>
        )}
      </section>

      <section>
        <h2>Past and cancelled</h2>
        {past.length === 0 ? (
          <p>No past appointments yet.</p>
        ) : (
          <div className="grid">
            {past.map((a) => <AppointmentCard key={a.id} appointment={a} />)}
          </div>
        )}
      </section>
    </main>
  );
}
