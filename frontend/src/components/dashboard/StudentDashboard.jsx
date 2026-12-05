import { useEffect, useState } from "react";
import { getStudentDashboard } from "../../services/DashboardService";
import StatCard from "./StatCard";
import EventCard from "../EventCard";
import Notice from "../Notice";
import "./dashboard.css";

// D1 (Uwera) - the student's own numbers and their next events.
export default function StudentDashboard({ onOpenMyEvents }) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getStudentDashboard().then(setData).catch((err) => setMessage({ type: "error", text: err.message }));
  }, []);

  if (!data) return <div className="dashboard"><h2>My dashboard</h2><Notice message={message} />{!message && <p className="muted">Loading…</p>}</div>;

  return (
    <div className="dashboard">
      <h2>My dashboard</h2>
      <div className="stat-grid">
        <StatCard value={data.confirmed} label="Confirmed seats" tone="ok" />
        <StatCard value={data.pending} label="Waiting for approval" tone="warn" />
        <StatCard value={data.waitlisted} label="On a waitlist" tone="info" />
        <StatCard value={data.attended} label="Events attended" tone="ok" />
      </div>
      <section className="dash-section">
        <h3>Coming up</h3>
        {data.upcoming.length === 0 ? (
          <p className="muted">You have no upcoming events. Browse Events to join one.</p>
        ) : (
          <div className="grid">
            {data.upcoming.map((ev) => <EventCard key={ev.id} event={ev} />)}
          </div>
        )}
        {onOpenMyEvents && (
          <p><button type="button" className="link" onClick={onOpenMyEvents}>See all my events</button></p>
        )}
      </section>
    </div>
  );
}