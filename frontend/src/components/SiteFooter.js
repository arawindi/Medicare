import Link from "next/link";
import { HOSPITAL } from "@/lib/hospital";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-grid">
          <div>
            <p><strong>MediChannel</strong></p>
            <p>Channelling and appointments for {HOSPITAL.name}.</p>
          </div>
          <nav aria-label="Footer">
            <h2>Quick links</h2>
            <ul>
              <li><Link href="/doctors">Find a doctor</Link></li>
              <li><Link href="/notices">Notices</Link></li>
              <li><Link href="/register">Create an account</Link></li>
              <li><Link href="/login">Log in</Link></li>
            </ul>
          </nav>
          <div>
            <h2>Contact</h2>
            <ul>
              <li><a href={`tel:${HOSPITAL.phoneRaw}`}>{HOSPITAL.phone}</a></li>
              <li><a href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</a></li>
              <li>{HOSPITAL.address}</li>
            </ul>
          </div>
          <div>
            <h2>Work hours</h2>
            <ul>
              {HOSPITAL.hours.map((h) => (
                <li key={h.days}>{h.days}: {h.time}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="footer-note">A university group project. All people, contact details and data shown are fictional.</p>
      </div>
    </footer>
  );
}
