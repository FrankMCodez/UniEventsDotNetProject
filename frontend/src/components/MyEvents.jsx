import { useEffect, useState } from "react";
import { getMyEvents, leaveEvent } from "../services/EventService";
import EventCard from "./EventCard";
import Notice from "./Notice";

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
      <Notice message={message} />
      {events.length === 0 && <p className="muted">You have not joined any event yet.</p>}
      <div className="grid">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev}>
            <button className="danger" onClick={() => handleLeave(ev.id)}>
              Leave
            </button>
          </EventCard>
        ))}
      </div>
    </div>
  );
}
