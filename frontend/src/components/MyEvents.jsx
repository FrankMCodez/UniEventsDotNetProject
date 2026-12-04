import { useEffect, useState } from "react";
import { getMyEvents, leaveEvent } from "../services/EventService";
import EventCard from "./EventCard";
import Notice from "./Notice";
import ActionButton from "./ui/ActionButton";
import StatusLegend from "./ui/StatusLegend";

// Student: events I joined
export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setEvents(await getMyEvents());
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleLeave(id) {
    try {
      await leaveEvent(id);
      setMessage({ type: "ok", text: "You left the event." });
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div>
      <h2>My Events</h2>
      <StatusLegend />
      <Notice message={message} />
      {events.length === 0 && <p className="muted">You have not joined any event yet.</p>}
      <div className="grid">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev}>
            <ActionButton variant="danger" onClick={() => handleLeave(ev.id)} workingLabel="Leaving...">
              Leave
            </ActionButton>
          </EventCard>
        ))}
      </div>
    </div>
  );
}
