import "./StatusBadge.css";

const STATUS_CONFIG = {
  approved: { label: "Approved", modifier: "approved", icon: "check" },
  confirmed: { label: "Confirmed", modifier: "confirmed", icon: "check" },
  pending: { label: "Pending", modifier: "pending", icon: "clock" },
  waitlisted: { label: "Waitlisted", modifier: "waitlisted", icon: "waitlist" },
  rejected: { label: "Rejected", modifier: "rejected", icon: "x" },
  cancelled: { label: "Cancelled", modifier: "cancelled", icon: "ban" },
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

// Displays an event or registration status with colour, icon, and readable text.
export default function StatusBadge({ status, className = "" }) {
  const raw = typeof status === "string" ? status.trim() : "";
  const key = raw.toLowerCase();
  const config = STATUS_CONFIG[key] ?? {
    label: raw || "Unknown",
    modifier: "unknown",
    icon: "info",
  };

  const classes = ["status-badge", `status-badge--${config.modifier}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} aria-label={`Status: ${config.label}`}>
      <StatusIcon name={config.icon} />
      <span>{config.label}</span>
    </span>
  );
}
