import Link from "next/link";
import { listAudit } from "@/lib/services/admin";
import { ACTION_LABEL, AUDIT_ACTIONS } from "@/lib/adminRules";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Audit log | MediChannel" };

const one = (v) => String(Array.isArray(v) ? v[0] : (v ?? "")).trim();

export default async function AdminAuditPage({ searchParams }) {
  const params = await searchParams;
  const requested = one(params?.action);
  const action = AUDIT_ACTIONS.some((a) => a.value === requested) ? requested : "";

  const entries = await listAudit({ action });

  return (
    <main className="page">
      <h1>Audit log</h1>
      <p className="muted">
        Logins, account changes, session cancellations and every time a consultation record is opened.
        This log is read only and holds no medical data.
      </p>

      <form method="get" role="search" className="form">
        <label htmlFor="action">Action</label>
        <select id="action" name="action" defaultValue={action}>
          <option value="">All actions</option>
          {AUDIT_ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
        <button type="submit">Filter</button>
        {action && <Link href="/admin/audit">Clear</Link>}
      </form>

      {entries.length === 0 ? (
        <p>{action ? "No entries match this filter." : "The audit log is empty."}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Time</th><th>User</th><th>Action</th><th>Details</th><th>IP address</th></tr>
            </thead>
            <tbody>
              {entries.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.time)}</td>
                  <td>{a.user}</td>
                  <td>{ACTION_LABEL[a.action] ?? a.action}</td>
                  <td>{a.summary}</td>
                  <td>{a.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}