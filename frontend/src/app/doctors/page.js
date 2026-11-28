import { searchDoctors, listSpecialisations } from "@/lib/services/catalogue";
import DoctorSearchForm from "@/components/DoctorSearchForm";
import DoctorCard from "@/components/DoctorCard";

export const metadata = { title: "Find a doctor | MediChannel" };

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function DoctorsPage({ searchParams }) {
  const sp = await searchParams;
  const type = one(sp.type);
  const date = one(sp.date);
  const filters = {
    name: one(sp.name).slice(0, 100),
    specialisation: one(sp.specialisation).slice(0, 100),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    type: type === "PHYSICAL" || type === "ONLINE" ? type : "",
  };

  const [doctors, specialisations] = await Promise.all([searchDoctors(filters), listSpecialisations()]);

  return (
    <main className="page">
      <h1>Find a doctor</h1>
      <DoctorSearchForm specialisations={specialisations} values={filters} />

      {doctors.length === 0 ? (
        <p>No doctors found. Try a different name, date or session type.</p>
      ) : (
        <>
          <p className="muted">{doctors.length} {doctors.length === 1 ? "doctor" : "doctors"} found</p>
          <div className="grid">
            {doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}
          </div>
        </>
      )}
    </main>
  );
}
