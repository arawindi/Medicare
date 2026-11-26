import { notFound } from "next/navigation";
import { getDoctor } from "@/lib/services/managerDoctors";
import { listCatalogue } from "@/lib/services/managerCatalogue";
import DoctorProfileForm from "@/components/DoctorProfileForm";

export const metadata = { title: "Edit doctor | MediChannel" };

export default async function EditDoctorPage({ params }) {
  const { id } = await params;
  const [doctor, specialisations] = await Promise.all([getDoctor(id), listCatalogue("specialisation")]);
  if (!doctor) notFound();

  return (
    <main className="page">
      <h1>Edit doctor</h1>
      <DoctorProfileForm doctor={doctor} specialisations={specialisations} />
    </main>
  );
}