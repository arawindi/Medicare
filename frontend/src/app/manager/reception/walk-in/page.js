import Link from "next/link";
import { listWalkInSessions } from "@/lib/services/managerReception";
import WalkInForm from "@/components/WalkInForm";

export const metadata = { title: "Walk-in booking | MediChannel" };

export default async function WalkInPage() {
  const sessions = await listWalkInSessions();

  return (
    <main className="page">
      <p><Link href="/manager/reception">← Reception</Link></p>
      <h1>Book a walk-in patient</h1>
      {sessions.length === 0 ? (
        <p>No physical sessions today have numbers left for walk-in patients.</p>
      ) : (
        <WalkInForm sessions={sessions} />
      )}
    </main>
  );
}