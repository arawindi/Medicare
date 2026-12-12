import { listNotices } from "@/lib/services/managerNotices";
import NoticeManager from "@/components/NoticeManager";

export const metadata = { title: "Notices | MediChannel" };

export default async function ManagerNoticesPage() {
  const notices = await listNotices();
  return (
    <main className="page">
      <h1>Notices</h1>
      <NoticeManager notices={notices} />
    </main>
  );
}