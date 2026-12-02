// Small helpers for showing event dates, times and seat status on the home page.

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-25" -> local Date (avoids the time-zone shift of new Date("2026-12-25"))
export function toDate(eventDate) {
  const [y, m, d] = String(eventDate).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function dateParts(eventDate) {
  const date = toDate(eventDate);
  return {
    weekday: DAYS[date.getDay()],
    day: date.getDate(),
    month: MONTHS[date.getMonth()],
    year: date.getFullYear(),
  };
}

// "Fri 25 Dec 2026"
export function longDate(eventDate) {
  const p = dateParts(eventDate);
  return `${p.weekday} ${p.day} ${p.month} ${p.year}`;
}

// "18:00:00" -> "6:00 PM"
export function niceTime(startTime) {
  const [h, m] = String(startTime).split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Open / Few seats left / Full
export function seatStatus(event) {
  if (event.seatsRemaining <= 0) return { key: "full", label: "Full" };
  if (event.seatsRemaining <= Math.max(5, Math.ceil(event.capacity * 0.1)))
    return { key: "few", label: "Few seats left" };
  return { key: "open", label: "Open" };
}

export function sortByDate(events) {
  return [...events].sort((a, b) =>
    `${a.eventDate} ${a.startTime}`.localeCompare(`${b.eventDate} ${b.startTime}`)
  );
}

// One colour per category, used when an event has no poster
const COLOURS = {
  academic: "#2f6fed",
  sports: "#1f9d6b",
  spiritual: "#7a4fd6",
  social: "#e07a2e",
  career: "#0f8fa3",
};
export function categoryColour(name) {
  return COLOURS[String(name).toLowerCase()] ?? "#3b4f8f";
}
