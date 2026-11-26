import Link from "next/link";
import { listDoctors } from "@/lib/services/managerDoctors";
import { formatLKR } from "@/lib/format";

export const metadata = { title: "Doctors | MediChannel" };

export default async function ManagerDoctorsPage() {
  const doctors = await listDoctors();

  return (
    <main className="page">
      <h1>Doctors</h1>
      <p><Link className="button" href="/manager/doctors/new">Add doctor</Link></p>

      {doctors.length === 0 ? (
        <p>No doctor profiles yet. Add the first one.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialisation</th>
                <th>SLMC no.</th>
                <th>Fee</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td>{d.fullName}</td>
                  <td>{d.specialisationName}</td>
                  <td>{d.slmcNumber}</td>
                  <td>{formatLKR(d.fee)}</td>
                  <td><Link href={`/manager/doctors/${d.id}/edit`} aria-label={`Edit ${d.fullName}`}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}