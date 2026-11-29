import { notFound } from "next/navigation";
import { getSession } from "@/lib/services/managerSessions";
import { listDoctors } from "@/lib/services/managerDoctors";
import { listCatalogue } from "@/lib/services/managerCatalogue";
import SessionForm from "@/components/SessionForm";

export const metadata = { title: "Edit session | MediChannel" };

export default async function EditSessionPage({ params }) {
  const { id } = await params;
  const [session, doctors, rooms] = await Promise.all([getSession(id), listDoctors(), listCatalogue("room")]);
  if (!session) notFound();

  return (
    <main className="page">
      <h1>Edit session</h1>
      <SessionForm session={session} doctors={doctors} rooms={rooms} />
    </main>
  );
}