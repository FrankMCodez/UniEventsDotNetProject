export default function StatusBadge({ status, kind }) {
  const label = status ?? "Unknown";
  const statusClass = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return <span className={`badge ${kind ?? ""} ${statusClass}`.trim()}>{label}</span>;
}
