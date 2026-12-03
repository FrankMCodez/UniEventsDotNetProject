import { useEffect, useState } from "react";
import { getOrganizedEvents, cancelEvent, getAttendees, checkIn } from "../services/EventService";
import EventCard from "./EventCard";
import EventForm from "./EventForm";
import Notice from "./Notice";
import ActionButton from "./ui/ActionButton";

// Attendee list and check-in for one event
function Attendees({ eventId }) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load() {
    try {
      setData(await getAttendees(eventId));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleCheckIn(userId) {
    try {
      await checkIn(eventId, userId);
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="attendees">
      <Notice message={message} />
      {data && (
        <>
          <strong>Registered students: {data.count}</strong>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Registered</th>
                <th>Check-in</th>
              </tr>
            </thead>
            <tbody>
              {data.attendees.map((a) => (
                <tr key={a.userId}>
                  <td>{a.fullName}</td>
                  <td>{new Date(a.registeredAt).toLocaleString()}</td>
                  <td>
                    {a.checkInTime ? (
                      "Present " + new Date(a.checkInTime).toLocaleTimeString()
                    ) : (
                      <ActionButton onClick={() => handleCheckIn(a.userId)} workingLabel="Checking in...">
                        Check in
                      </ActionButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

// Organizer: my events with edit, cancel and attendees
export default function OrganizerEvents({ initialMessage }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState(initialMessage ? { type: "ok", text: initialMessage } : null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setItems(await getOrganizedEvents());
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleCancel(id) {
    if (!window.confirm("Cancel this event?")) return;
    try {
      await cancelEvent(id);
      setMessage({ type: "ok", text: "Event cancelled." });
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  if (editing) {
    return (
      <EventForm
        event={editing}
        onDone={(text) => {
          setEditing(null);
          if (text) setMessage({ type: "ok", text });
          load();
        }}
      />
    );
  }

  return (
    <div>
      <h2>My events (organizer)</h2>
      <Notice message={message} />
      {items.length === 0 && <p className="muted">You have not created any event yet.</p>}
      <div className="grid">
        {items.map(({ event, rejectReason }) => (
          <EventCard
            key={event.id}
            event={event}
            extra={
              <>
                {rejectReason && <p className="notice error">Rejected: {rejectReason}</p>}
                {openId === event.id && <Attendees eventId={event.id} />}
              </>
            }
          >
            <button className="secondary" onClick={() => setEditing(event)} disabled={event.status === "Cancelled"}>
              Edit
            </button>
            <button className="secondary" onClick={() => setOpenId(openId === event.id ? null : event.id)}>
              {openId === event.id ? "Hide attendees" : "Attendees"}
            </button>
            <ActionButton
              variant="danger"
              onClick={() => handleCancel(event.id)}
              disabled={event.status === "Cancelled"}
              workingLabel="Cancelling..."
            >
              Cancel
            </ActionButton>
          </EventCard>
        ))}
      </div>
    </div>
  );
}
