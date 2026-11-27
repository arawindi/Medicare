import Link from "next/link";
import { getAdminDashboard } from "@/lib/services/admin";
import StatCard from "@/components/StatCard";
import { ACTION_LABEL } from "@/lib/adminRules";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Admin dashboard | MediChannel" };

export default async function AdminDashboardPage() {
  const { stats, recentActivity } = await getAdminDashboard();

  return (
    <main className="page">
      <h1>System dashboard</h1>

      <section>
        <h2>Accounts</h2>
        <div className="grid">
          <StatCard label="Patients" value={stats.usersByRole.CUSTOMER} />
          <StatCard label="Doctors" value={stats.usersByRole.DOCTOR} />
          <StatCard label="Managers" value={stats.usersByRole.MANAGER} />
          <StatCard label="Admins" value={stats.usersByRole.ADMIN} />
          <StatCard label="Active accounts" value={stats.activeUsers} />
          <StatCard label="Deactivated accounts" value={stats.inactiveUsers} />
        </div>
      </section>

      <section>
        <h2>Today</h2>
        <div className="grid">
          <StatCard label="Logins" value={stats.loginsToday} />
          <StatCard label="Failed logins" value={stats.failedLoginsToday} />
        </div>
      </section>

      <section>
        <h2>Recent activity</h2>
        {recentActivity.length === 0 ? (
          <p>No activity yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Time</th><th>User</th><th>Action</th><th>Details</th></tr>
              </thead>
              <tbody>
                {recentActivity.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateTime(a.time)}</td>
                    <td>{a.user}</td>
                    <td>{ACTION_LABEL[a.action] ?? a.action}</td>
                    <td>{a.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p><Link href="/admin/audit">View the full audit log</Link></p>
      </section>
    </main>
  );
}