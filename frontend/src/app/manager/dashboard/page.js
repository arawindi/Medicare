import { getManagerDashboard } from "@/lib/services/managerDashboard";
import StatCard from "@/components/StatCard";
<<<<<<< Updated upstream
=======
import ManagerSessionLiveCell from "@/components/ManagerSessionLiveCell";
>>>>>>> Stashed changes
import { formatDate, formatTime, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Manager dashboard | MediChannel" };

const money = new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 });

export default async function ManagerDashboardPage() {
  const { todaySessions, report } = await getManagerDashboard();
  const total = report.physicalCount + report.onlineCount;
  const busiest = Math.max(1, ...report.appointmentsPerDay.map((d) => d.count));

  return (
    <main className="page">
      <h1>Dashboard</h1>

      <section>
        <h2>Today&rsquo;s sessions</h2>
        {todaySessions.length === 0 ? (
          <p>There are no sessions today.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Booked</th>
                  <th>Now serving</th>
                </tr>
              </thead>
              <tbody>
                {todaySessions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.doctorName}
                      <br />
                      <span className="muted">{s.specialisation}</span>
                    </td>
                    <td>{formatTime(s.startTime)} – {formatTime(s.endTime)}</td>
                    <td>{s.type === "ONLINE" ? "Online" : `Physical, ${s.room}`}</td>
                    <td><span className="badge">{STATUS_LABEL[s.status] ?? s.status}</span></td>
                    <td>{s.bookedCount} of {s.maxPatients}</td>
<<<<<<< Updated upstream
                    <td>{s.status === "IN_PROGRESS" ? (s.nowServing ?? "Not started") : "–"}</td>
=======
                    <td><ManagerSessionLiveCell sessionId={s.id} initialNowServing={s.nowServing} initialStatus={s.status} /></td>
>>>>>>> Stashed changes
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2>Last 7 days</h2>
        <div className="grid">
          <StatCard label="Appointments" value={total} />
          <StatCard label="Physical" value={report.physicalCount} note={total ? `${Math.round((report.physicalCount / total) * 100)}% of all` : undefined} />
          <StatCard label="Online" value={report.onlineCount} note={total ? `${Math.round((report.onlineCount / total) * 100)}% of all` : undefined} />
          <StatCard label="No-show rate" value={`${report.noShowRate.toFixed(1)}%`} />
          <StatCard label="Revenue" value={money.format(report.revenue)} />
        </div>
      </section>

      <section>
        <h2>Appointments per day</h2>
        {report.appointmentsPerDay.length === 0 ? (
          <p>No appointments in this period.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Appointments</th><th><span className="sr-only">Chart</span></th></tr>
              </thead>
              <tbody>
                {report.appointmentsPerDay.map((d) => (
                  <tr key={d.date}>
                    <td>{formatDate(d.date)}</td>
                    <td>{d.count}</td>
                    <td style={{ width: "40%" }} aria-hidden="true">
                      <div style={{ height: 8, width: `${(d.count / busiest) * 100}%`, background: "currentColor", opacity: 0.6, borderRadius: 4 }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2>Top doctors</h2>
        {report.topDoctors.length === 0 ? (
          <p>No data yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Doctor</th><th>Appointments</th></tr>
              </thead>
              <tbody>
                {report.topDoctors.map((d) => (
                  <tr key={d.name}><td>{d.name}</td><td>{d.appointments}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2>Average rating per doctor</h2>
        {report.ratings.length === 0 ? (
          <p>No feedback has been approved yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Doctor</th><th>Average rating</th><th>Feedback</th></tr>
              </thead>
              <tbody>
                {report.ratings.map((r) => (
                  <tr key={r.doctorName}>
                    <td>{r.doctorName}</td>
                    <td>{r.average.toFixed(1)} / 5</td>
                    <td>{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}