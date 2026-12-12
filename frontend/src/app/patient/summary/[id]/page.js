import Link from "next/link";
import { notFound } from "next/navigation";
import { getSummary } from "@/lib/services/consultations";
import PrintButton from "@/components/PrintButton";
import FeedbackForm from "@/components/FeedbackForm";
import Rating from "@/components/Rating";
import { formatDate, formatTime } from "@/lib/format";

export const metadata = { title: "Consultation summary | MediChannel" };

export default async function SummaryPage({ params }) {
  const { id } = await params;
  const summary = await getSummary(id);
  if (!summary) notFound();

  const { appointment, consultation, feedback } = summary;
  const { session } = appointment;

  return (
    <main className="page medium">
      <Link className="no-print" href="/patient/appointments">← My appointments</Link>
      <h1>Consultation summary</h1>

      <dl className="details">
        <dt>Doctor</dt>
        <dd>{session.doctor.fullName}, {session.doctor.specialisation}</dd>
        <dt>Date</dt>
        <dd>{formatDate(session.date)}, {formatTime(session.startTime)}</dd>
        <dt>Type</dt>
        <dd>{session.type === "ONLINE" ? "Online consultation" : "Physical examination"}</dd>
        <dt>Reference</dt>
        <dd>{appointment.bookingReference}</dd>
      </dl>

      <h2>Diagnosis</h2>
      <p>{consultation.diagnosis}</p>

      <h2>Advice</h2>
      <p>{consultation.advice}</p>

      <h2>Prescription</h2>
      {consultation.prescription.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Medicine</th><th>Dosage</th><th>How often</th><th>For</th></tr>
            </thead>
            <tbody>
              {consultation.prescription.map((p, i) => (
                <tr key={i}>
                  <td>{p.medicine}</td>
                  <td>{p.dosage}</td>
                  <td>{p.frequency}</td>
                  <td>{p.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No medicines were prescribed.</p>
      )}

      <p className="no-print"><PrintButton /></p>

      <section className="no-print">
        <h2>Your feedback</h2>
        {feedback ? (
          <>
            <p><Rating value={feedback.rating} /></p>
            {feedback.comment && <p>{feedback.comment}</p>}
            <p className="muted">Thank you. Feedback can be given once for each appointment.</p>
          </>
        ) : (
          <FeedbackForm appointmentId={appointment.id} />
        )}
      </section>
    </main>
  );
}
