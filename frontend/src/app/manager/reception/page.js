import Link from "next/link";
import { listTodayAppointments } from "@/lib/services/managerReception";
import AppointmentRowActions from "@/components/AppointmentRowActions";
import { APPOINTMENT_STATUS_LABEL, formatDate, formatTime } from "@/lib/format";
import { todayColombo } from "@/lib/today";

export const metadata = { title: "Reception | MediChannel" };

export default async function ManagerReceptionPage({ searchParams }) {
  const params = await searchParams;
  const q = String(Array.isArray(params?.q) ? params.q[0] : (params?.q ?? "")).trim();
  const appointments = await listTodayAppointments(q);

  return (
    <main className="page">
      <h1>Reception</h1>
      <p>Today, {formatDate(todayColombo())}</p>
      <p><Link className="button" href="/manager/reception/walk-in">Book a walk-in patient</Link></p>

      <form method="get" role="search" className="form">
        <label htmlFor="q">Search by patient name, number or booking reference</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={100} />
        <button type="submit">Search</button>
        {q && <Link href="/manager/reception">Clear</Link>}
      </form>

      {appointments.length === 0 ? (
        <p>{q ? "No appointments match your search." : "There are no appointments today."}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Patient</th>
                <th>Doctor and time</th>
                <th>Type</th>
                <th>Reference</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td>{a.number}</td>
                  <td>{a.patientName}</td>
                  <td>
                    {a.doctorName}
                    <br />
                    <span className="muted">
                      {formatTime(a.startTime)} – {formatTime(a.endTime)}, estimated {formatTime(a.estimatedTime)}
                    </span>
                  </td>
                  <td>{a.type === "ONLINE" ? "Online" : `Physical, ${a.roomName}`}</td>
                  <td>{a.reference}</td>
                  <td><span className="badge">{APPOINTMENT_STATUS_LABEL[a.status] ?? a.status}</span></td>
                  <td>
                    {a.paymentStatus === "PAID" ? `Paid (${a.paymentMethod === "CARD" ? "Card" : "Cash"})` : "Pending"}
                  </td>
                  <td><AppointmentRowActions appointment={a} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}