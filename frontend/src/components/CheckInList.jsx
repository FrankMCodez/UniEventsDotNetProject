import { useEffect, useState } from "react";
import { getAttendees, checkIn } from "../services/EventService";
import StatusBadge from "./ui/StatusBadge";
import ActionButton from "./ui/ActionButton";
import Notice from "./Notice";

// C3 (Mihigo) - organizer check-in at the door: search by name, one Check in button per student,
// and live registered / present / absent counts.
export default function CheckInList({ eventId }) {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function load() {
    try {
      setData(await getAttendees(eventId));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleCheckIn(attendee) {
    try {
      await checkIn(eventId, attendee.userId);
      setMessage({ type: "ok", text: `${attendee.fullName} is checked in.` });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  if (!data) return <Notice message={message} />;
  const present = data.attendees.filter((a) => a.checkInTime).length;
  const absent = Math.max(0, data.count - present);
  const term = search.trim().toLowerCase();
  const shown = term
    ? data.attendees.filter((a) => a.fullName.toLowerCase().includes(term))
    : data.attendees;

  return (
    <section className="attendees" aria-label="Check-in">
      <Notice message={message} />
      <p>
        <strong>{present}</strong> of <strong>{data.count}</strong> confirmed students are present (
        <strong>{absent}</strong> absent).
      </p>
      <input
        type="search"
        aria-label="Find a student by name"
        placeholder="Find a student by name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <table>
        <caption className="sr-only">Confirmed students</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Registered</th>
            <th scope="col">Check-in</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((a) => (
            <tr key={a.userId}>
              <td>{a.fullName}</td>
              <td>{new Date(a.registeredAt).toLocaleString()}</td>
              <td>
                {a.checkInTime ? (
                  <StatusBadge status="Attended" />
                ) : (
                  <ActionButton action="check-in" onClick={() => handleCheckIn(a)} />
                )}
              </td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr>
              <td colSpan={3} className="muted">
                No student matches “{search}”.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
