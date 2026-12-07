import { useEffect, useState } from "react";
import { getAdminDashboard } from "../../services/DashboardService";
import { getReport, getActivity } from "../../services/AdminService";
import { getOrganizerRequests } from "../../services/AccountService";
import { getEventPage } from "../../services/EventService";
import Notice from "../Notice";
import StatusBadge from "../ui/StatusBadge";
import { Bars, Card, DashboardShell, Empty, Gauge, Kpi, Loading, Podium, clock, daysFromToday, timeAgo } from "./widgets";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayLabel = (isoDay) => {
  const [y, m, d] = isoDay.split("-").map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d}`;
};

// Dot colour per action in the activity feed
function tone(action = "") {
  if (/Failed|Rejected|Cancelled|Disabled/.test(action)) return "danger";
  if (/Approved|Enabled|SignedIn|CheckedIn/.test(action)) return "ok";
  if (/Updated|Requested/.test(action)) return "warn";
  return "info";
}

// "EventApproved" -> "Event approved"
const words = (action = "") =>
  action.replace(/([a-z])([A-Z])/g, (m, a, b) => `${a} ${b.toLowerCase()}`);

export const ADMIN_SECTIONS = [
  ["Overview", [["dashboard", "Admin overview"]]],
  ["Manage", [["admin", "Users, events & categories"], ["activity", "Activity log"], ["security", "Security & MFA"]]],
];

// D3 (Uwera) data, redesigned by Frank after the "Admin overview" mock-up.
// Everything shown comes from the API; parts whose request fails are simply left out.
export default function AdminDashboard({ onNavigate, onOpenActivity }) {
  const [data, setData] = useState(null);
  const [extra, setExtra] = useState({});
  const [message, setMessage] = useState(null);
  const navigate = onNavigate ?? ((key) => key === "activity" && onOpenActivity?.());

  useEffect(() => {
    let alive = true;
    getAdminDashboard()
      .then((d) => alive && setData(d))
      .catch((err) => alive && setMessage({ type: "error", text: err.message }));
    Promise.allSettled([getReport(), getOrganizerRequests(), getEventPage({}, 1, 50),
      getActivity({ action: "SignInFailed", pageSize: 100 })]).then(([report, requests, feed, failed]) => {
      if (!alive) return;
      setExtra({
        report: report.value, requests: requests.value ?? [], upcoming: feed.value?.items ?? [],
        failed: failed.value?.items ?? [],
      });
    });
    return () => { alive = false; };
  }, []);

  if (!data) {
    return message ? <div className="dashboard"><h2>Admin overview</h2><Notice message={message} /></div> : <Loading title="Admin overview" />;
  }

  const count = (list, name) => list.find((row) => row.name === name)?.count ?? 0;
  const weekTotal = data.registrationsLast7Days.reduce((sum, d) => sum + d.count, 0);
  const live = count(data.eventsByStatus, "Approved");
  const startingThisWeek = (extra.upcoming ?? []).filter((e) => daysFromToday(e.eventDate) <= 7).length;
  const requests = extra.requests ?? [];
  const report = extra.report;
  const topEvents = (report?.events ?? []).filter((e) => e.registrations > 0)
    .sort((a, b) => b.registrations - a.registrations).map((e) => ({ name: e.title, value: e.registrations }));
  const failed24h = (extra.failed ?? []).filter((a) => Date.now() - new Date(a.createdAt).getTime() < 86400000).length;
  const roles = [["Students", count(data.usersByRole, "Student")], ["Organizers", count(data.usersByRole, "Organizer")],
    ["Admins", count(data.usersByRole, "Admin")]];
  const toReview = data.pendingApprovals + requests.length;

  return (
    <DashboardShell title="Admin overview" subtitle="The whole platform at a glance" sections={ADMIN_SECTIONS}
      current="dashboard" onNavigate={navigate}
      actions={<button type="button" className="board-btn" onClick={() => navigate("admin")}>Review requests ({toReview})</button>}>
      <Notice message={message} />

      <div className="kpi-row">
        <Kpi label="Total users" value={data.totalUsers.toLocaleString()}
          note={data.inactiveUsers ? `${data.inactiveUsers} inactive` : "All accounts active"} />
        <Kpi label="Live events" value={live} note={`${startingThisWeek} start this week`} />
        <Kpi label="Seats confirmed" value={(report?.totalRegistrations ?? weekTotal).toLocaleString()}
          note={`${weekTotal} new in the last 7 days`} tone={weekTotal > 0 ? "up" : "muted"} />
        <Kpi label="Pending approvals" value={data.pendingApprovals}
          note={`${requests.length} organizer request${requests.length === 1 ? "" : "s"} waiting`} tone={toReview ? "warn" : "muted"} />
      </div>

      <div className="board-grid">
        <Card title="Top events" subtitle="Confirmed seats · all time">
          {topEvents.length ? <Podium items={topEvents} unit="confirmed seats" /> : <Empty>No registrations yet.</Empty>}
        </Card>
        <Card title="Registrations" subtitle="Last 7 days">
          <Bars label="Registrations per day"
            items={data.registrationsLast7Days.map((d) => ({ label: dayLabel(d.day), value: d.count }))} />
        </Card>
      </div>

      <div className="board-grid wide-right">
        <Card title="Ticket check-ins" subtitle="Checked in at the door · all events">
          {report ? (
            <Gauge label="Checked in" value={report.totalAttended} total={report.totalRegistrations} />
          ) : <Empty>Not available.</Empty>}
        </Card>
        <Card title="Organizer requests" subtitle="Awaiting admin approval"
          action={requests.length > 0 && <button type="button" className="board-btn small" onClick={() => navigate("admin")}>Review</button>}>
          {requests.length === 0 ? <Empty>No requests are waiting.</Empty> : (
            <div className="board-table-wrap">
              <table className="board-table">
                <caption className="sr-only">Organizer requests</caption>
                <thead><tr><th scope="col">#</th><th scope="col">Applicant</th><th scope="col">Reason</th><th scope="col">Status</th><th scope="col">Submitted</th></tr></thead>
                <tbody>
                  {requests.slice(0, 5).map((r, i) => (
                    <tr key={r.userId}>
                      <td className="num">{i + 1}</td>
                      <td><strong>{r.fullName}</strong></td>
                      <td>{r.reason}</td>
                      <td><StatusBadge status="Pending" /></td>
                      <td>{timeAgo(r.requestedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="board-grid">
        <Card title="Security" subtitle="Accounts & sign-in">
          <span className="kpi-label">Accounts by role</span>
          <div className="split-bar" role="img" aria-label={roles.map(([n, c]) => `${n} ${c}`).join(", ")}>
            {roles.map(([n, c]) => <span key={n} style={{ width: `${(100 * c) / Math.max(1, data.totalUsers)}%` }} />)}
          </div>
          <div className="split-legend">
            {roles.map(([n, c], i) => (
              <span key={n}><i style={{ background: ["var(--board-green)", "var(--board-blue)", "#f5a524"][i] }} />{n} {c}</span>
            ))}
          </div>
          <div className="stat-trio">
            <div><strong className="t-warn">{failed24h}</strong><span>Failed sign-ins · 24h</span></div>
            <div><strong className="t-danger">{data.inactiveUsers}</strong><span>Inactive accounts</span></div>
            <div><strong>{roles[1][1] + roles[2][1]}</strong><span>Staff (MFA required)</span></div>
          </div>
        </Card>
        <Card title="Activity log" subtitle="Latest platform actions"
          action={<button type="button" className="board-link" onClick={() => navigate("activity")}>Open the full activity log</button>}>
          {data.recentActivity.length === 0 ? <Empty>Nothing has been recorded yet.</Empty> : (
            <ul className="feed">
              {data.recentActivity.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <span className={`dot dot-${tone(a.action)}`} aria-hidden="true" />
                  <span>
                    <span className="sr-only">{a.action}: </span>{words(a.action)}{a.userName && <> · {a.userName}</>}
                    {a.details && <span className="when"> · {a.details}</span>}
                  </span>
                  <time dateTime={a.createdAt}>
                    {Date.now() - new Date(a.createdAt).getTime() < 86400000 ? clock(a.createdAt) : timeAgo(a.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
