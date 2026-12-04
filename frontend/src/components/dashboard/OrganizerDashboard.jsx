import { useEffect, useState } from "react";
import { getOrganizerDashboard } from "../../services/DashboardService";
import StatCard from "./StatCard";
import StatusBadge from "../../ui/StatusBadge";
import Notice from "../Notice";
import "./dashboard.css";

// D2 (Uwera) - how the organizer's events are doing.
export default function OrganizerDashboard() {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getOrganizerDashboard().then(setData).catch((err) => setMessage({ type: "error", text: err.message }));
  }, []);

  if (!data) return <div className="dashboard"><h2>Organizer dashboard</h2><Notice message={message} />{!message && <p className="muted">Loading…</p>}</div>;
  const pendingApproval = data.eventsByStatus.find((s) => s.name === "Pending")?.count ?? 0;

  return (
    <div className="dashboard">
      <h2>Organizer dashboard</h2>
      <div className="stat-grid">
        <StatCard value={data.totalEvents} label="Events created" />
        <StatCard value={data.upcomingApproved} label="Upcoming (approved)" tone="ok" />
        <StatCard value={pendingApproval} label="Waiting for admin approval" tone="warn" />
        <StatCard value={data.pendingRequests} label="Join requests to answer" tone="warn" />
        <StatCard value={data.totalConfirmed} label="Confirmed seats" tone="info" />
        <StatCard value={`${data.attendanceRatePercent}%`} label="Attendance rate" tone="ok" hint="past events only" />
      </div>
      <section className="dash-section">
        <h3>My events</h3>
        {data.events.length === 0 ? (
          <p className="muted">You have not created any event yet.</p>
        ) : (
          <div className="attendees">
            <table>
              <caption className="sr-only">My events and their registrations</caption>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Seats taken</th>
                  <th scope="col">Pending</th>
                  <th scope="col">Waitlist</th>
                  <th scope="col">Checked in</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((e) => (
                  <tr key={e.eventId}>
                    <td>{e.title}</td>
                    <td>{e.eventDate}</td>
                    <td><StatusBadge status={e.status} kind="event" /></td>
                    <td>{e.confirmed + e.pending} / {e.capacity}</td>
                    <td>{e.pending}</td>
                    <td>{e.waitlisted}</td>
                    <td>{e.checkedIn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}