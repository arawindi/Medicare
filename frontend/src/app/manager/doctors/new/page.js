import { listCatalogue } from "@/lib/services/managerCatalogue";
import DoctorProfileForm from "@/components/DoctorProfileForm";

export const metadata = { title: "Add doctor | MediChannel" };

export default async function NewDoctorPage() {
  const specialisations = await listCatalogue("specialisation");
  return (
    <main className="page">
      <h1>Add doctor</h1>
      <DoctorProfileForm specialisations={specialisations} />
    </main>
  );
}