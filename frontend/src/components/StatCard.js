// One number on a dashboard, with a label.
export default function StatCard({ label, value, note }) {
  return (
    <div className="card">
      <p className="muted" style={{ margin: 0 }}>{label}</p>
      <p style={{ fontSize: "1.75rem", fontWeight: 700, margin: "0.25rem 0" }}>{value}</p>
      {note && <p className="muted" style={{ margin: 0 }}>{note}</p>}
    </div>
  );
}