import Link from "next/link";
import { notFound } from "next/navigation";
import { getConsultation } from "@/lib/services/doctorConsultations";
import ChatBox from "@/components/ChatBox";
import ConsultationNotes from "@/components/ConsultationNotes";

export const metadata = { title: "Consultation | MediChannel" };

export default async function DoctorConsultationPage({ params }) {
  const { id } = await params;
  const consultation = await getConsultation(id);
  if (!consultation) notFound();
  const { patientName, sessionId, ended, messages, summary } = consultation;

  return (
    <main className="page">
      <p><Link href={`/doctor/sessions/${sessionId}`}>← Back to session</Link></p>
      <h1>Consultation with {patientName}</h1>
      <p><span className="badge">{ended ? "Ended" : "In progress"}</span></p>

      <div className="stack">
        <ChatBox appointmentId={id} patientName={patientName} initialMessages={messages} readOnly={ended} />

        {!ended && <ConsultationNotes appointmentId={id} />}

        {ended && summary && (
          <section className="card" aria-label="Consultation summary">
            <h2>Summary</h2>
            <dl className="details">
              <dt>Diagnosis</dt>
              <dd>{summary.diagnosis}</dd>
              <dt>Advice</dt>
              <dd>{summary.advice}</dd>
            </dl>
            {summary.prescription.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr>
                  </thead>
                  <tbody>
                    {summary.prescription.map((r, i) => (
                      <tr key={i}>
                        <td>{r.medicine}</td>
                        <td>{r.dosage}</td>
                        <td>{r.frequency}</td>
                        <td>{r.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}