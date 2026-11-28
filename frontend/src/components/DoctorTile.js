import Link from "next/link";
import { initials } from "@/lib/format";

// A small doctor card for the home page.
export default function DoctorTile({ doctor }) {
  return (
    <article className="card interactive">
      <div className="card-head">
        <span className="avatar" aria-hidden="true">{initials(doctor.fullName)}</span>
        <div>
          <h3><Link href={`/doctors/${doctor.id}`}>{doctor.fullName}</Link></h3>
          <p className="muted">{doctor.specialisation}</p>
        </div>
      </div>
      <p className="muted">{doctor.qualifications}</p>
      <Link href={`/doctors/${doctor.id}`}>View sessions</Link>
    </article>
  );
}
