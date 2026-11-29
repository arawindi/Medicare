import { listNotifications } from "@/lib/services/notifications";
import MarkAllReadButton from "@/components/MarkAllReadButton";
import { formatDateTime, NOTIFICATION_LABEL } from "@/lib/format";

export const metadata = { title: "Notifications | MediChannel" };

export default async function NotificationsPage() {
  const items = (await listNotifications()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const hasUnread = items.some((n) => !n.read);

  return (
    <main className="page medium">
      <h1>Notifications</h1>
      {hasUnread && <MarkAllReadButton />}

      {items.length === 0 ? (
        <p>You have no notifications yet.</p>
      ) : (
        <ul className="stack list-plain">
          {items.map((n) => (
            <li key={n.id} className={n.read ? "card" : "card unread"}>
              <p>
                {!n.read && <span className="badge">New</span>}{" "}
                <span className="badge">{NOTIFICATION_LABEL[n.type] ?? n.type}</span>{" "}
                <span className="muted">{formatDateTime(n.createdAt)}</span>
              </p>
              <p>{n.message}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
