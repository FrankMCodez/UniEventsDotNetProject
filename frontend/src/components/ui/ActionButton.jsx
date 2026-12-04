import { useEffect, useRef, useState } from "react";
import "./status.css";

// C4 - one button per action. Each action has one label, one style and a "busy" label,
// so the same action looks the same everywhere.
export const ACTIONS = {
  join: { label: "Join", busy: "Joining…", variant: "primary" },
  "join-waitlist": { label: "Join waitlist", busy: "Joining…", variant: "secondary" },
  request: { label: "Request to join", busy: "Sending…", variant: "primary" },
  leave: { label: "Leave event", busy: "Leaving…", variant: "danger" },
  "cancel-request": { label: "Cancel request", busy: "Cancelling…", variant: "secondary" },
  "leave-waitlist": { label: "Leave waitlist", busy: "Leaving…", variant: "secondary" },
  "check-in": { label: "Check in", busy: "Checking in…", variant: "primary" },
  approve: { label: "Approve", busy: "Approving…", variant: "primary" },
  reject: { label: "Reject", busy: "Rejecting…", variant: "danger" },
  edit: { label: "Edit", busy: "Opening…", variant: "secondary" },
  "cancel-event": { label: "Cancel event", busy: "Cancelling…", variant: "danger" },
};

const LEGACY_VARIANT_CLASSES = {
  primary: "",
  secondary: "secondary",
  danger: "danger",
  link: "link",
};

// Which single action a student should see for an event, from their registration status.
// Returns null when there is nothing to do (e.g. the request was declined or the student attended).
export function nextStudentAction({
  status,
  registrationMode = "Open",
  seatsRemaining = 1,
  checkedIn = false,
} = {}) {
  if (checkedIn) return null;
  switch (status) {
    case "Confirmed":
      return "leave";
    case "Pending":
      return "cancel-request";
    case "Waitlisted":
      return "leave-waitlist";
    case "Rejected":
      return null;
    default: // not registered yet, or Cancelled
      if (seatsRemaining <= 0) return "join-waitlist";
      return registrationMode === "Approval" ? "request" : "join";
  }
}

// Supports both Thursday's `action` key API and Wednesday's `children` / `workingLabel` / `variant` API.
export default function ActionButton({
  action,
  children,
  label,
  onClick,
  onError,
  workingLabel,
  variant,
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...rest
}) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const config = action !== undefined ? ACTIONS[action] : null;
  if (action !== undefined && !config) {
    return null;
  }

  const resolvedVariant = variant ?? config?.variant ?? "primary";
  const idleText = label ?? children ?? config?.label ?? "";
  const busyText = workingLabel ?? config?.busy ?? "Working...";

  const isBusy = Boolean(loading || busy);
  const isDisabled = Boolean(disabled || isBusy);

  async function handleClick(event) {
    if (isDisabled || busyRef.current || typeof onClick !== "function") {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      await onClick(event);
    } catch (err) {
      if (typeof onError === "function") {
        onError(err);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  const legacyClass = LEGACY_VARIANT_CLASSES[resolvedVariant] ?? "";
  const classes = [
    "action-button",
    `action-${resolvedVariant}`,
    "action-btn",
    legacyClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={isBusy}
      onClick={handleClick}
      {...rest}
    >
      {isBusy && <span className="action-btn__spinner" aria-hidden="true" />}
      <span>{isBusy ? busyText : idleText}</span>
    </button>
  );
}
