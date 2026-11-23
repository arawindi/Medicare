import Link from "next/link";

export const metadata = { title: "Patient dashboard | MediChannel" };

export default function PatientDashboard() {
  return (
    <main className="page">
      <h1>Patient dashboard</h1>
      <ul className="session-list">
        <li><Link href="/doctors">Find a doctor</Link></li>
        <li><Link href="/patient/appointments">My appointments</Link></li>
        <li><Link href="/patient/notifications">Notifications</Link></li>
        <li><Link href="/patient/profile">My profile</Link></li>
      </ul>
    </main>
  );
}
