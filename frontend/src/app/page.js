import Link from "next/link";
import { Fragment } from "react";
import DoctorTile from "@/components/DoctorTile";
import { searchDoctors, listSpecialisations } from "@/lib/services/catalogue";
import { HOSPITAL } from "@/lib/hospital";

const STEPS = [
  { title: "Find a doctor", text: "Search by name, specialisation, date or session type." },
  { title: "Book your number", text: "Pick a session and get a number with an estimated time." },
  { title: "Follow your queue", text: "See which number the doctor is seeing, from home or the waiting room." },
];

const FEATURES = [
  { title: "Live queue", text: "No more waiting for hours without knowing your turn." },
  { title: "Online consultations", text: "Talk to your doctor in a private chat, then read your notes and prescription." },
  { title: "Private records", text: "Your personal and medical details are encrypted and seen only by you and your doctor." },
];

export default async function Home() {
  // If the data cannot be loaded the page still shows, just without those sections.
  const [doctors, specialisations] = await Promise.all([
    searchDoctors().catch(() => []),
    listSpecialisations().catch(() => []),
  ]);
  const featured = doctors.slice(0, 3);

  return (
    <main className="page">
      <section className="hero">
        <div>
          <h1>See your doctor without the long wait.</h1>
          <p className="lead">Book a visiting doctor at {HOSPITAL.name}, get your number, and follow the queue live.</p>
          <div className="hero-actions">
            <Link className="button" href="/doctors">Book an appointment</Link>
            <Link className="button secondary" href="/register">Create an account</Link>
          </div>
          <p className="muted">Already registered? <Link href="/login">Log in</Link></p>
        </div>
        <aside className="queue-card" aria-hidden="true">
          <p className="queue-tag">Example</p>
          <p>Now serving</p>
          <p className="big">12</p>
          <p>Your number 15 · about 20 minutes</p>
        </aside>
      </section>

      {doctors.length > 0 && (
        <section className="stats" aria-label="MediChannel in numbers">
          <div>
            <span className="stat-number">{doctors.length}</span>
            <span className="stat-label">Doctors</span>
          </div>
          <div>
            <span className="stat-number">{specialisations.length}</span>
            <span className="stat-label">Specialisations</span>
          </div>
          <div>
            <span className="stat-number">6</span>
            <span className="stat-label">Days a week</span>
          </div>
        </section>
      )}

      <section>
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card">
              <span className="step-number">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {featured.length > 0 && (
        <section>
          <div className="section-head">
            <h2>Our doctors</h2>
            <Link href="/doctors">View all doctors</Link>
          </div>
          <div className="grid">
            {featured.map((d) => <DoctorTile key={d.id} doctor={d} />)}
          </div>
        </section>
      )}

      {specialisations.length > 0 && (
        <section>
          <h2>Specialisations</h2>
          <div className="tile-grid">
            {specialisations.map((s) => (
              <Link key={s.id} className="tile" href={`/doctors?specialisation=${encodeURIComponent(s.name)}`}>
                <span className="tile-icon" aria-hidden="true">{s.name[0]}</span>
                <span>{s.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Why MediChannel</h2>
        <div className="grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="info-grid">
        <div className="card">
          <h2>Work hours</h2>
          <dl className="details">
            {HOSPITAL.hours.map((h) => (
              <Fragment key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
        <div className="card">
          <h2>Contact</h2>
          <dl className="details">
            <dt>Phone</dt>
            <dd><a href={`tel:${HOSPITAL.phoneRaw}`}>{HOSPITAL.phone}</a></dd>
            <dt>Email</dt>
            <dd><a href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</a></dd>
            <dt>Address</dt>
            <dd>{HOSPITAL.address}</dd>
          </dl>
        </div>
      </section>

      <section className="cta-band">
        <div>
          <h2>Fully dedicated to your health</h2>
          <p>Book a visiting doctor in a few minutes.</p>
        </div>
        <Link className="button" href="/doctors">Book an appointment</Link>
      </section>
    </main>
  );
}
