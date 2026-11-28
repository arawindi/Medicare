import Link from "next/link";
import { formatDate, formatTime } from "@/lib/format";

export default function SessionRow({ session }) {
  const cancelled = session.status === "CANCELLED";
  const online = session.type === "ONLINE";
  const left = cancelled ? "Cancelled" : session.numbersLeft > 0 ? `${session.numbersLeft} left` : "Fully booked";
  return (
    <li className="session-row">
      <Link href={`/sessions/${session.id}`}>
        {formatDate(session.date)}, {formatTime(session.startTime)}
      </Link>
      <span className="badge" data-tone={online ? "info" : undefined}>{online ? "Online" : "Physical"}</span>
      <span className="muted">{left}</span>
    </li>
  );
}
