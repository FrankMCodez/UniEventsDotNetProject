import { useEffect, useState } from "react";
import { getOrganizedEvents, cancelEvent } from "../services/EventService";
import EventCard from "./EventCard";
import EventForm from "./EventForm";
import JoinRequests from "./JoinRequests";
import CheckInList from "./CheckInList";
import Notice from "./Notice";
import ActionButton from "./ui/ActionButton";

// Organizer: my events with edit, cancel, join requests, and check-in (Mihigo, C1 & C3).
export default function OrganizerEvents({ initialMessage }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(null); // { id, panel: "requests" | "checkin" }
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

  function toggle(id, panel) {
    setOpen(open?.id === id && open.panel === panel ? null : { id, panel });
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
        {items.map(({ event, rejectReason }) => {
          const isOpen = (panel) => open?.id === event.id && open.panel === panel;
          const approved = event.status === "Approved";
          return (
            <EventCard
              key={event.id}
              event={event}
              extra={
                <>
                  {rejectReason && <p className="notice error">Rejected: {rejectReason}</p>}
                  {isOpen("requests") && <JoinRequests eventId={event.id} onChanged={load} />}
                  {isOpen("checkin") && <CheckInList eventId={event.id} />}
                </>
              }
            >
              <button
                className="secondary"
                onClick={() => setEditing(event)}
                disabled={event.status === "Cancelled"}
              >
                Edit
              </button>
              <button
                className="secondary"
                onClick={() => toggle(event.id, "requests")}
                disabled={!approved}
                aria-expanded={isOpen("requests")}
              >
                {isOpen("requests") ? "Hide requests" : "Join requests"}
              </button>
              <button
                className="secondary"
                onClick={() => toggle(event.id, "checkin")}
                disabled={!approved}
                aria-expanded={isOpen("checkin")}
              >
                {isOpen("checkin") ? "Hide check-in" : "Check-in"}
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
          );
        })}
      </div>
    </div>
  );
}
