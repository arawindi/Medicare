const LABEL = {
  simulated: "Demo updates",
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
  offline: "Offline",
};
const TONE = { simulated: "info", connecting: "warn", live: "success", reconnecting: "warn", offline: "danger" };

// Small label that shows whether the live updates are working.
export default function LiveBadge({ status }) {
  return <span className="badge" data-tone={TONE[status]}>{LABEL[status] ?? status}</span>;
}
