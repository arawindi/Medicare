import Link from "next/link";
import { listFeedback } from "@/lib/services/managerFeedback";
import FeedbackRowActions from "@/components/FeedbackRowActions";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Feedback | MediChannel" };

const FILTERS = [
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "HIDDEN", label: "Hidden" },
  { key: "ALL", label: "All" },
];
const STATUS_LABEL = { PENDING: "Pending", APPROVED: "Approved", HIDDEN: "Hidden" };

export default async function ManagerFeedbackPage({ searchParams }) {
  const params = await searchParams;
  const requested = String(Array.isArray(params?.status) ? params.status[0] : (params?.status ?? "PENDING"));
  const filter = FILTERS.some((f) => f.key === requested) ? requested : "PENDING";

  const all = await listFeedback();
  const count = (key) => (key === "ALL" ? all.length : all.filter((f) => f.status === key).length);
  const shown = filter === "ALL" ? all : all.filter((f) => f.status === filter);

  return (
    <main className="page">
      <h1>Feedback</h1>
      <p className="muted">Only approved feedback is public and counts in the doctors&rsquo; average ratings.</p>

      <nav aria-label="Filter feedback" style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/manager/feedback?status=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            style={{ fontWeight: filter === f.key ? 700 : 400 }}
          >
            {f.label} ({count(f.key)})
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p>{filter === "ALL" ? "No feedback yet." : `No ${filter.toLowerCase()} feedback.`}</p>
      ) : (
        <div className="stack">
          {shown.map((f) => {
            const rating = Math.min(5, Math.max(0, Math.round(f.rating)));
            return (
              <article key={f.id} className="card">
                <h3>{f.doctorName}</h3>
                <p>
                  <span aria-hidden="true">{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span> {rating} out of 5{" "}
                  <span className="badge">{STATUS_LABEL[f.status] ?? f.status}</span>
                </p>
                <p style={{ whiteSpace: "pre-wrap" }}>{f.comment}</p>
                <p className="muted">{formatDateTime(f.createdAt)}</p>
                <FeedbackRowActions feedback={f} />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}