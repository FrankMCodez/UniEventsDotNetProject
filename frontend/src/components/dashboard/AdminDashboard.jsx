import { useEffect, useState } from "react";
import { getAdminDashboard } from "../../services/DashboardService";
import StatCard from "./StatCard";
import Notice from "../Notice";
import "./dashboard.css";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayLabel = (isoDay) => {
  const [y, m, d] = isoDay.split("-").map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d}`;
};

// D3 (Uwera) - the whole platform at a glance, plus the latest activity.
export default function AdminDashboard({ onOpenActivity }) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getAdminDashboard().then(setData).catch((err) => setMessage({ type: "error", text: err.message }));
  }, []);

  if (!data) return <div className="dashboard"><h2>Admin dashboard</h2><Notice message={message} />{!message && <p className="muted">Loading…</p>}</div>;
  const count = (list, name) => list.find((row) => row.name === name)?.count ?? 0;
  const maxDay = Math.max(1, ...data.registrationsLast7Days.map((d) => d.count));
  const weekTotal = data.registrationsLast7Days.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="dashboard">
      <h2>Admin dashboard</h2>
      <div className="stat-grid">
        <StatCard value={data.totalUsers} label="Users" hint={`${data.inactiveUsers} inactive`} />
        <StatCard value={count(data.usersByRole, "Student")} label="Students" tone="info" />
        <StatCard value={count(data.usersByRole, "Organizer")} label="Organizers" tone="info" />
        <StatCard value={data.pendingApprovals} label="Events waiting for approval" tone="warn" />
        <StatCard value={count(data.eventsByStatus, "Approved")} label="Approved events" tone="ok" />
        <StatCard value={weekTotal} label="Registrations this week" tone="ok" />
      </div>

      <section className="dash-section">
        <h3>Registrations, last 7 days</h3>
        <div className="bar-chart" role="img"
          aria-label={`Registrations per day: ${data.registrationsLast7Days.map((d) => `${dayLabel(d.day)} ${d.count}`).join(", ")}`}>
          {data.registrationsLast7Days.map((d) => (
            <div className="bar" key={d.day}>
              <b>{d.count}</b>
              <span className="fill" style={{ height: `${(d.count / maxDay) * 100}%` }} />
              <span>{dayLabel(d.day)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="dash-section">
        <h3>Latest activity</h3>
        {data.recentActivity.length === 0 ? (
          <p className="muted">Nothing has been recorded yet.</p>
        ) : (
          <ul>
            {data.recentActivity.map((a) => (
              <li key={a.id}>
                <span className="muted">{new Date(a.createdAt).toLocaleString()}</span> · <strong>{a.action}</strong>
                {a.userName && <> by {a.userName}</>}
                {a.details && <span className="muted"> · {a.details}</span>}
              </li>
            ))}
          </ul>
        )}
        {onOpenActivity && (
          <p><button type="button" className="link" onClick={onOpenActivity}>Open the full activity log</button></p>
        )}
      </section>
    </div>
  );
}