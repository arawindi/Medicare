import { listCatalogue } from "@/lib/services/managerCatalogue";
<<<<<<< Updated upstream
=======
import { listUnlinkedDoctorAccounts } from "@/lib/services/managerDoctors";
>>>>>>> Stashed changes
import DoctorProfileForm from "@/components/DoctorProfileForm";

export const metadata = { title: "Add doctor | MediChannel" };

export default async function NewDoctorPage() {
<<<<<<< Updated upstream
  const specialisations = await listCatalogue("specialisation");
  return (
    <main className="page">
      <h1>Add doctor</h1>
      <DoctorProfileForm specialisations={specialisations} />
    </main>
  );
}
=======
  const [specialisations, availableAccounts] = await Promise.all([
    listCatalogue("specialisation"),
    listUnlinkedDoctorAccounts(),
  ]);
  return (
    <main className="page">
      <h1>Add doctor</h1>
      {availableAccounts.length === 0 && (
        <p className="notice" role="status">No unlinked doctor login accounts are available. An ADMIN must create a DOCTOR account before a manager can create its profile.</p>
      )}
      <DoctorProfileForm specialisations={specialisations} availableAccounts={availableAccounts} />
    </main>
  );
}
>>>>>>> Stashed changes
