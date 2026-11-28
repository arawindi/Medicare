import { HOSPITAL } from "@/lib/hospital";

// The thin bar above the header with phone, hours and email.
export default function TopBar() {
  return (
    <div className="topbar">
      <div>
        <span>Call us: <a href={`tel:${HOSPITAL.phoneRaw}`}>{HOSPITAL.phone}</a></span>
        <span>{HOSPITAL.hoursShort}</span>
        <span><a href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</a></span>
      </div>
    </div>
  );
}
