import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { getStudentDashboard } from "../../services/DashboardService";
import { getEventPage, getMyEvents, joinEvent } from "../../services/EventService";
import { getMyStatuses } from "../../services/RegistrationService";
import StatusBadge from "../ui/StatusBadge";
import Dialog from "../ui/Dialog";
import Notice from "../Notice";
import { Bars, Card, DashboardShell, Empty, Gauge, Loading, daysFromToday, shortDate } from "./widgets";

export const STUDENT_SECTIONS = [
  ["Me", [["dashboard", "My dashboard"], ["events", "Discover events"], ["my", "My events"]]],
  ["Account", [["organizer", "Become an organizer"], ["security", "Profile & MFA"]]],
];

const SEMESTER_GOAL = 10;
const CATEGORY_COLOURS = { Academic: "#60a5fa", Sports: "#34d399", Spiritual: "#c084fc", Social: "#f472b6", Career: "#f5a524" };
const colourOf = (category) => CATEGORY_COLOURS[category] ?? "#60a5fa";
const time = (t = "") => t.slice(0, 5);

function ticketText(event, user) {
  return `UNIEVENTS|EVENT:${event.id}|STUDENT:${user?.id ?? "?"}`;
}

// Downloads an .ics file the student can open in Outlook, Google or Apple Calendar.
// Events have no end time in UniEvents, so 2 hours is assumed.
export function calendarFile(event) {
  const [y, m, d] = event.eventDate.split("-");
  const [hh, mm] = time(event.startTime).split(":");
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const endHour = String(Math.min(23, Number(hh) + 2)).padStart(2, "0");
  const clean = (s = "") => s.replace(/[,;\\]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UniEvents AUCA//EN", "BEGIN:VEVENT",
    `UID:unievents-${event.id}@auca`, `DTSTART:${start}`, `DTEND:${y}${m}${d}T${endHour}${mm}00`,
    `SUMMARY:${clean(event.title)}`, `LOCATION:${clean(event.venue)}`,
    `DESCRIPTION:${clean(`${event.organizer} - ${event.description ?? ""}`)}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

function addToCalendar(event) {
  const blob = new Blob([calendarFile(event)], { type: "text/calendar" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${event.title.replace(/[^\w]+/g, "-")}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function useQr(text) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!text) return undefined;
    QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M" })
      .then((svg) => alive && setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch(() => {});
    return () => { alive = false; };
  }, [text]);
  return src;
}

const CHIP = { Confirmed: ["", "Confirmed"], Pending: ["warn", "Waiting for approval"], Waitlisted: ["info", "Waitlisted"] };

// D1 (Uwera) data, redesigned by Frank after the student mock-up.
export default function StudentDashboard({ user, onNavigate, onOpenMyEvents }) {
  const [data, setData] = useState(null);
  const [mine, setMine] = useState({ events: [], statuses: [] });
  const [feed, setFeed] = useState([]);
  const [message, setMessage] = useState(null);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const navigate = onNavigate ?? ((key) => key === "my" && onOpenMyEvents?.());

  const load = useCallback(() => {
    let alive = true;
    getStudentDashboard().then((d) => alive && setData(d))
      .catch((err) => alive && setMessage({ type: "error", text: err.message }));
    Promise.allSettled([getMyEvents(), getMyStatuses(), getEventPage({}, 1, 12)]).then(([events, statuses, page]) => {
      if (!alive) return;
      setMine({ events: events.value ?? [], statuses: statuses.value ?? [] });
      setFeed(page.value?.items ?? []);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => load(), [load]);

  const next = data?.nextEvent ?? null;
  const qr = useQr(next ? ticketText(next, user) : null);

  if (!data) {
    return message ? <div className="dashboard"><h2>My dashboard</h2><Notice message={message} /></div> : <Loading title="My dashboard" />;
  }

  const statusOf = (eventId) => mine.statuses.find((s) => s.eventId === eventId);
  const active = mine.events.filter((e) => ["Confirmed", "Pending", "Waitlisted"].includes(statusOf(e.id)?.status ?? "Confirmed"));
  const thisWeek = active.filter((e) => { const d = daysFromToday(e.eventDate); return d >= 0 && d <= 7; }).length;
  const nextStatus = next ? statusOf(next.id)?.status ?? "Confirmed" : null;
  const joinedIds = new Set(mine.statuses.filter((s) => s.status !== "Cancelled").map((s) => s.eventId));
  const recommended = feed.filter((e) => !joinedIds.has(e.id)).slice(0, 3);
  const byCategory = new Map();
  mine.events.forEach((e) => byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + 1));
  const registrations = [...mine.events].sort((a, b) => b.eventDate.localeCompare(a.eventDate)).slice(0, 6);
  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  async function register(event) {
    setBusy(event.id);
    try {
      const result = await joinEvent(event.id);
      setMessage({ type: "ok", text: result?.message ?? `You joined "${event.title}".` });
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <DashboardShell title={`Hi, ${firstName}`}
      subtitle={`You have ${thisWeek} event${thisWeek === 1 ? "" : "s"} this week`}
      sections={STUDENT_SECTIONS} current="dashboard" onNavigate={navigate}
      actions={<button type="button" className="board-btn outline" onClick={() => navigate("events")}>Find events</button>}>
      <Notice message={message} />

      <div className="board-grid wide-left">
        {next ? (
          <section className="board-card ticket-hero" aria-label="Your next event">
            <div className="qr">{qr ? <img src={qr} alt={`Ticket code for ${next.title}`} /> : null}</div>
            <div>
              <span className={`next-chip ${CHIP[nextStatus]?.[0] ?? ""}`}>{CHIP[nextStatus]?.[1] ?? nextStatus} · Next up</span>
              <h3>{next.title}</h3>
              <p>{shortDate(next.eventDate)} · {time(next.startTime)} · {next.venue} · {next.organizer}</p>
              <div className="board-actions">
                <button type="button" className="board-btn" onClick={() => setTicketOpen(true)}>Open ticket</button>
                <button type="button" className="board-btn outline" onClick={() => addToCalendar(next)}>Add to calendar</button>
              </div>
            </div>
          </section>
        ) : (
          <Card title="No upcoming events" subtitle="Join an event and your ticket appears here.">
            <button type="button" className="board-btn" onClick={() => navigate("events")}>Discover events</button>
          </Card>
        )}
        <Card title="Semester goal" subtitle="Events attended">
          <Gauge label="Events attended" value={data.attended} total={SEMESTER_GOAL}
            caption={`of ${SEMESTER_GOAL} events · ${Math.min(100, Math.round((100 * data.attended) / SEMESTER_GOAL))}%`} />
        </Card>
      </div>

      <div className="section-title">
        <h3>Recommended for you</h3>
        <button type="button" className="board-link" onClick={() => navigate("events")}>See all events</button>
      </div>
      {recommended.length === 0 ? <Empty>You have joined every upcoming event. Nice!</Empty> : (
        <div className="rec-grid">
          {recommended.map((e) => (
            <article key={e.id} className="board-card rec" style={{ "--rec-colour": colourOf(e.category) }}>
              <span className="strip" aria-hidden="true" />
              <span className="cat">{e.category}</span>
              <h4>{e.title}</h4>
              <p>{shortDate(e.eventDate)} · {e.venue} · {e.organizer}</p>
              <div className="rec-foot">
                <span>{e.seatsRemaining > 0 ? `${e.seatsRemaining} seats left` : "Full · waitlist open"}</span>
                <button type="button" className="board-btn blue small" disabled={busy === e.id} onClick={() => register(e)}>
                  {busy === e.id ? "Joining…" : e.seatsRemaining > 0 ? (e.registrationMode === "Approval" ? "Request" : "Register") : "Join waitlist"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="board-grid wide-left">
        <Card title="My registrations" subtitle="Latest first"
          action={<button type="button" className="board-link" onClick={() => navigate("my")}>See all</button>}>
          {registrations.length === 0 ? <Empty>You have not joined any event yet.</Empty> : (
            <div className="board-table-wrap">
              <table className="board-table">
                <caption className="sr-only">My registrations</caption>
                <thead><tr><th scope="col">Event</th><th scope="col">Date</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {registrations.map((e) => {
                    const s = statusOf(e.id);
                    return (
                      <tr key={e.id}>
                        <td><strong>{e.title}</strong></td>
                        <td>{shortDate(e.eventDate)}</td>
                        <td><StatusBadge status={s?.checkedIn ? "Attended" : s?.status ?? "Confirmed"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="My interests" subtitle="My events by category">
          {byCategory.size === 0 ? <Empty>Join events to see your interests.</Empty> : (
            <Bars label="My events by category" items={[...byCategory].map(([label, value]) => ({ label, value }))} />
          )}
        </Card>
      </div>

      <Dialog open={ticketOpen && Boolean(next)} title={next ? `Ticket · ${next.title}` : "Ticket"} onClose={() => setTicketOpen(false)}>
        {next && (
          <div>
            <div className="ticket-qr">{qr && <img src={qr} alt={`Ticket code for ${next.title}`} />}</div>
            <p className="ticket-code">UE-{next.id}-{user?.id ?? ""}</p>
            <p><strong>{user?.fullName}</strong> · <StatusBadge status={nextStatus} /></p>
            <p>{shortDate(next.eventDate)} at {time(next.startTime)} · {next.venue}</p>
            <p className="muted">Show this ticket at the entrance. The organizer checks you in by name.</p>
          </div>
        )}
      </Dialog>
    </DashboardShell>
  );
}
