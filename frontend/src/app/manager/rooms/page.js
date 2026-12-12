import { listCatalogue } from "@/lib/services/managerCatalogue";
import CatalogueManager from "@/components/CatalogueManager";

export const metadata = { title: "Rooms | MediChannel" };

export default async function ManagerRoomsPage() {
  const items = await listCatalogue("room");
  return (
    <main className="page">
      <h1>Rooms</h1>
      <CatalogueManager kind="room" items={items} />
    </main>
  );
}