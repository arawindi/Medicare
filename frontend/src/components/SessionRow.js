import Link from "next/link";
import { formatDate, formatTime } from "@/lib/format";

export default function SessionRow({ session }) {
  const cancelled = session.status === "CANCELLED";
  const left = cancelled ? "Cancelled" : session.numbersLeft > 0 ? `${session.numbersLeft} left` : "Fully booked";
  return (
    <li className="session-row">
      <Link href={`/sessions/${session.id}`}>
        {formatDate(session.date)}, {formatTime(session.startTime)}
      </Link>
      <span className="badge">{session.type === "ONLINE" ? "Online" : "Physical"}</span>
      <span className="muted">{left}</span>
    </li>
  );
}
