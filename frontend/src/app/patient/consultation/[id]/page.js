import Link from "next/link";
import { notFound } from "next/navigation";
import { getConsultation } from "@/lib/services/chat";
import ChatRoom from "@/components/ChatRoom";

export const metadata = { title: "Online consultation | MediChannel" };

export default async function ConsultationPage({ params }) {
  const { id } = await params;
  const consultation = await getConsultation(id);
  if (!consultation) notFound();

  return (
    <main className="page medium">
      <Link href="/patient/appointments">← My appointments</Link>
      <h1>Online consultation</h1>
      <p className="muted">{consultation.doctor.fullName}, {consultation.doctor.specialisation}</p>
      <ChatRoom
        appointmentId={consultation.appointmentId}
        doctorName={consultation.doctor.fullName}
        initialStatus={consultation.status}
        initialMessages={consultation.messages}
      />
    </main>
  );
}
