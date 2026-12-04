import { describeStatus } from "./statuses";
import "./status.css";

const ICONS = {
  Approved: "check",
  Confirmed: "check",
  Attended: "check",
  Pending: "clock",
  Waitlisted: "waitlist",
  Rejected: "x",
  Cancelled: "ban",
};

function StatusIcon({ name }) {
  return (
    <svg
      className="status-badge__icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "check" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v4.5l3 2" />
        </>
      )}
      {name === "waitlist" && (
        <>
          <path d="M6 4h12" />
          <path d="M6 20h12" />
          <path d="M8 4v4l4 4-4 4v4" />
          <path d="M16 4v4l-4 4 4 4v4" />
        </>
      )}
      {name === "x" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </>
      )}
      {name === "ban" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m5.8 5.8 12.4 12.4" />
        </>
      )}
      {name === "info" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </>
      )}
    </svg>
  );
}

// C3 - shows a status with its colour, icon, and readable words (never colour alone).
// kind: "registration" (Confirmed, Pending, Waitlisted...) or "event" (Pending, Approved, Rejected, Cancelled)
export default function StatusBadge({ status, kind = "registration", className = "" }) {
  const raw = typeof status === "string" ? status.trim() : "";
  const info = describeStatus(raw, kind);
  const iconKey = Object.keys(ICONS).find((key) => key.toLowerCase() === raw.toLowerCase());
  const icon = iconKey ? ICONS[iconKey] : "info";
  const modifier = iconKey ? iconKey.toLowerCase() : "unknown";

  const classes = ["status-badge", `tone-${info.tone}`, `status-badge--${modifier}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={classes}
      title={info.meaning || undefined}
      aria-label={`Status: ${info.label}`}
    >
      <StatusIcon name={icon} />
      <span>{info.label}</span>
    </span>
  );
}
