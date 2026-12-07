import { useEffect, useState } from "react";
import { getOrganizerDashboard } from "../../services/DashboardService";
import { getAttendees } from "../../services/EventService";
import StatusBadge from "../ui/StatusBadge";
import Notice from "../Notice";
import { Bars, Card, DashboardShell, Empty, Gauge, Kpi, Loading, Meter, Podium, daysFromToday, shortDate } from "./widgets";

export const ORGANIZER_SECTIONS = [
  ["Workspace", [["dashboard", "Organizer workspace"], ["organized", "My events"], ["create", "Create event"],
    ["organized", "Attendees & check-in"]]],
  ["More", [["events", "Browse events"], ["security", "Security & MFA"]]],
];

const taken = (e) => e.confirmed + e.pending;
const isFull = (e) => taken(e) >= e.capacity;

// D2 (Uwera) data, redesigned by Frank after the "Organizer workspace" mock-up.
export default function OrganizerDashboard({ user, onNavigate }) {
  const [data, setData] = useState(null);
  const [attendance, setAttendance] = useState(null); // { byHour, hourEvent, members }
  const [message, setMessage] = useState(null);
  const navigate = onNavigate ?? (() => {});

  useEffect(() => {
    let alive = true;
    getOrganizerDashboard()
      .then(async (d) => {
        if (!alive) return;
        setData(d);
        // Check-ins: who came, and at what hour (only events where someone was checked in).
        const withCheckIns = d.events.filter((e) => e.checkedIn > 0)
          .sort((a, b) => b.eventDate.localeCompare(a.eventDate)).slice(0, 10);
        const lists = await Promise.allSettled(withCheckIns.map((e) => getAttendees(e.eventId)));
        if (!alive) return;
        const members = new Map();
        let byHour = null;
        let hourEvent = null;
        lists.forEach((result, index) => {
          const people = result.value ?? [];
          people.filter((p) => p.checkInTime).forEach((p) => members.set(p.fullName, (members.get(p.fullName) ?? 0) + 1));
          if (!byHour && people.some((p) => p.checkInTime)) {
            hourEvent = withCheckIns[index];
            const hours = new Map();
            people.filter((p) => p.checkInTime).forEach((p) => {
              const h = new Date(p.checkInTime).getHours();
              hours.set(h, (hours.get(h) ?? 0) + 1);
            });
            const first = Math.min(...hours.keys());
            const last = Math.max(...hours.keys(), first + 5);
            byHour = [];
            for (let h = first; h <= last; h++) byHour.push({ label: `${String(h).padStart(2, "0")}h`, value: hours.get(h) ?? 0 });
          }
        });
        setAttendance({
          byHour, hourEvent,
          members: [...members].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
        });
      })
      .catch((err) => alive && setMessage({ type: "error", text: err.message }));
    return () => { alive = false; };
  }, []);

  if (!data) {
    return message ? <div className="dashboard"><h2>Organizer workspace</h2><Notice message={message} /></div> : <Loading title="Organizer workspace" />;
  }

  const events = [...data.events].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const upcoming = events.filter((e) => daysFromToday(e.eventDate) >= 0 && e.status !== "Cancelled" && e.status !== "Rejected");
  const next = upcoming.find((e) => e.status === "Approved") ?? upcoming[0];
  const waitlisted = data.events.reduce((sum, e) => sum + e.waitlisted, 0);
  const fullEvents = data.events.filter((e) => e.status === "Approved" && isFull(e)).length;
  const thisWeek = upcoming.filter((e) => daysFromToday(e.eventDate) <= 7).length;
  const attention = [
    ...data.events.filter((e) => e.pending > 0).map((e) => ({ key: `r${e.eventId}`, tone: "warn",
      text: `${e.pending} join request${e.pending === 1 ? "" : "s"} for "${e.title}"`, go: "organized" })),
    ...data.events.filter((e) => e.status === "Pending").map((e) => ({ key: `p${e.eventId}`, tone: "info",
      text: `"${e.title}" is waiting for admin approval`, go: "organized" })),
    ...data.events.filter((e) => e.status === "Rejected").map((e) => ({ key: `x${e.eventId}`, tone: "danger",
      text: `"${e.title}" was rejected - edit and resubmit`, go: "organized" })),
  ];

  return (
    <DashboardShell title="Organizer workspace" subtitle={`${user?.fullName ?? "My events"} · all my events`}
      sections={ORGANIZER_SECTIONS} current="dashboard" onNavigate={navigate}
      actions={<>
        <button type="button" className="board-btn outline" onClick={() => navigate("organized")}>Check in attendees</button>
        <button type="button" className="board-btn" onClick={() => navigate("create")}>+ Create event</button>
      </>}>
      <div className="kpi-row">
        <Kpi label="My events" value={data.totalEvents} note={`${thisWeek} this week · ${data.upcomingApproved} upcoming approved`} />
        <Kpi label="Seats taken" value={data.totalConfirmed.toLocaleString()}
          note={data.pendingRequests ? `${data.pendingRequests} requests to answer` : "No requests waiting"}
          tone={data.pendingRequests ? "warn" : "muted"} />
        <Kpi label="Check-in rate" value={`${Math.round(data.attendanceRatePercent)}%`} note="Past events" tone="up" />
        <Kpi label="Waitlisted" value={waitlisted} note={`Across ${fullEvents} full event${fullEvents === 1 ? "" : "s"}`}
          tone={waitlisted ? "warn" : "muted"} />
      </div>

      <div className="board-grid wide-right">
        <Card title="Seats taken" subtitle={next ? `${next.title} · ${shortDate(next.eventDate)}` : "Next event"}>
          {next ? (
            <Gauge label={`Seats taken for ${next.title}`} value={taken(next)} total={next.capacity}
              caption={`of ${next.capacity} seats · ${Math.round((100 * taken(next)) / next.capacity)}%`} />
          ) : <Empty>No upcoming events. Create one to see its seats here.</Empty>}
        </Card>
        <Card title="Check-ins by hour"
          subtitle={attendance?.hourEvent ? `${attendance.hourEvent.title} · ${shortDate(attendance.hourEvent.eventDate)}` : "Most recent event with check-ins"}>
          {!attendance ? <Empty>Loading…</Empty> : attendance.byHour
            ? <Bars label="Check-ins per hour" items={attendance.byHour} />
            : <Empty>Nobody has been checked in yet.</Empty>}
        </Card>
      </div>

      <Card title="My events" subtitle="Upcoming and recent">
        {events.length === 0 ? <Empty>You have not created any event yet.</Empty> : (
          <div className="board-table-wrap">
            <table className="board-table">
              <caption className="sr-only">My events and their registrations</caption>
              <thead>
                <tr><th scope="col">Event</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Seats</th>
                  <th scope="col">Waitlist</th><th scope="col">Checked in</th><th scope="col">Capacity</th></tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.eventId}>
                    <td><strong>{e.title}</strong></td>
                    <td>{shortDate(e.eventDate)}</td>
                    <td><StatusBadge status={e.status} kind="event" /></td>
                    <td>{e.status === "Cancelled" ? "—" : `${taken(e)} / ${e.capacity}`}</td>
                    <td>{e.waitlisted}</td>
                    <td>{e.checkedIn}</td>
                    <td><Meter value={e.status === "Cancelled" ? 0 : taken(e)} total={e.capacity}
                      tone={e.status === "Cancelled" ? "none" : isFull(e) ? "full" : daysFromToday(e.eventDate) === 0 ? "live" : "ok"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="board-grid">
        <Card title="Most active members" subtitle="Events attended · my events">
          {!attendance ? <Empty>Loading…</Empty> : attendance.members.length
            ? <Podium items={attendance.members} unit="events attended" />
            : <Empty>Members appear here once they are checked in.</Empty>}
        </Card>
        <Card title="Needs your attention" subtitle="Requests, approvals and rejections">
          {attention.length === 0 ? <Empty>All clear - nothing is waiting for you.</Empty> : (
            <ul className="feed">
              {attention.slice(0, 6).map((a) => (
                <li key={a.key}>
                  <span className={`dot dot-${a.tone}`} aria-hidden="true" />
                  <span>{a.text}</span>
                  <button type="button" className="board-link" onClick={() => navigate(a.go)}>Open</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
