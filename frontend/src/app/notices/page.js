import { listNotices } from "@/lib/services/notices";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Notices | MediChannel" };

export default async function NoticesPage() {
  const notices = await listNotices();

  return (
    <main className="page medium">
      <h1>Hospital notices</h1>
      {notices.length === 0 ? (
        <p>There are no notices right now.</p>
      ) : (
        <ul className="stack list-plain">
          {notices.map((n) => (
            <li key={n.id} className="card">
              <h2>{n.title}</h2>
              <p className="muted">{formatDate(n.publishedAt)}</p>
              <p>{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
