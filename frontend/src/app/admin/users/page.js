import Link from "next/link";
import { listUsers } from "@/lib/services/admin";
import UserRowActions from "@/components/UserRowActions";
import { ROLE_FILTER_OPTIONS, ROLE_LABEL } from "@/lib/adminRules";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Users | MediChannel" };

const one = (v) => String(Array.isArray(v) ? v[0] : (v ?? "")).trim().slice(0, 100);

export default async function AdminUsersPage({ searchParams }) {
  const params = await searchParams;
  const q = one(params?.q);
  const requestedRole = one(params?.role);
  const role = ROLE_FILTER_OPTIONS.some((o) => o.value === requestedRole) ? requestedRole : "";

  const users = await listUsers({ q, role });

  return (
    <main className="page">
      <h1>Users</h1>
      <p><Link className="button" href="/admin/users/new">Create staff account</Link></p>

      <form method="get" role="search" className="form">
        <label htmlFor="q">Search by name or email</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={100} />
        <label htmlFor="role">Role</label>
        <select id="role" name="role" defaultValue={role}>
          <option value="">All roles</option>
          {ROLE_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <button type="submit">Search</button>
        {(q || role) && <Link href="/admin/users">Clear</Link>}
      </form>

      {users.length === 0 ? (
        <p>{q || role ? "No users match your search." : "There are no users yet."}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.fullName}
                    <br />
                    <span className="muted">{u.email}</span>
                  </td>
                  <td>{ROLE_LABEL[u.role] ?? u.role}</td>
                  <td>
                    <span className="badge">{u.active ? "Active" : "Deactivated"}</span>
                    {u.mustChangePassword && (
                      <>
                        <br />
                        <span className="muted">Must change password</span>
                      </>
                    )}
                  </td>
                  <td>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Never"}</td>
                  <td><UserRowActions user={u} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}