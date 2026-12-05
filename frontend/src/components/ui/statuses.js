// C3 - shared colour code for registration and event statuses.
// Tones: ok (green), warn (amber), info (blue), danger (red), neutral (grey).

export const REGISTRATION_STATUSES = {
  Confirmed: { label: "Confirmed", tone: "ok", meaning: "You have a seat." },
  Pending: { label: "Pending approval", tone: "warn", meaning: "Waiting for the organizer to accept your request." },
  Waitlisted: { label: "Waitlisted", tone: "info", meaning: "The event is full. You move up if a seat frees." },
  Cancelled: { label: "Cancelled", tone: "neutral", meaning: "You left this event." },
  Rejected: { label: "Declined", tone: "danger", meaning: "The organizer declined your request." },
  Attended: { label: "Attended", tone: "ok", meaning: "You were checked in at the door." },
};

export const EVENT_STATUSES = {
  Pending: { label: "Awaiting approval", tone: "warn", meaning: "An admin must approve this event." },
  Approved: { label: "Approved", tone: "ok", meaning: "Visible to students." },
  Rejected: { label: "Rejected", tone: "danger", meaning: "An admin rejected this event." },
  Cancelled: { label: "Cancelled", tone: "neutral", meaning: "The organizer cancelled this event." },
};

function findEntry(table, key) {
  if (!key) return null;
  if (table[key]) return table[key];
  const lower = key.toLowerCase();
  const match = Object.keys(table).find((name) => name.toLowerCase() === lower);
  return match ? table[match] : null;
}

export function describeStatus(status, kind = "registration") {
  const raw = typeof status === "string" ? status.trim() : "";
  const primary = kind === "event" ? EVENT_STATUSES : REGISTRATION_STATUSES;
  const secondary = kind === "event" ? REGISTRATION_STATUSES : EVENT_STATUSES;

  const matched = findEntry(primary, raw) ?? (kind === "registration" ? findEntry(secondary, raw) : null);
  if (matched) return matched;

  return { label: raw || "Unknown", tone: "neutral", meaning: "" };
}
