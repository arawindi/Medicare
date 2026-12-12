import { listCatalogue } from "@/lib/services/managerCatalogue";
import CatalogueManager from "@/components/CatalogueManager";

export const metadata = { title: "Specialisations | MediChannel" };

export default async function ManagerSpecialisationsPage() {
  const items = await listCatalogue("specialisation");
  return (
    <main className="page">
      <h1>Specialisations</h1>
      <CatalogueManager kind="specialisation" items={items} />
    </main>
  );
}