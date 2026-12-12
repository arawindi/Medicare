import { listDoctors } from "@/lib/services/managerDoctors";
import { listCatalogue } from "@/lib/services/managerCatalogue";
import SessionForm from "@/components/SessionForm";

export const metadata = { title: "Add session | MediChannel" };

export default async function NewSessionPage() {
  const [doctors, rooms] = await Promise.all([listDoctors(), listCatalogue("room")]);
  return (
    <main className="page">
      <h1>Add session</h1>
      <SessionForm doctors={doctors} rooms={rooms} />
    </main>
  );
}