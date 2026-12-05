import { useEffect, useState } from "react";
import { getMyEvents } from "../services/EventService";
import useMyStatuses from "../hooks/useMyStatuses";
import EventCard from "./EventCard";
import StudentEventAction from "./StudentEventAction";
import StatusLegend from "./ui/StatusLegend";
import Notice from "./Notice";

// Student: events I joined, with status (Confirmed / Pending / Waitlisted) and one action each.
export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState(null);
  const [showLegend, setShowLegend] = useState(false);
  const { statusOf, reload: reloadStatuses } = useMyStatuses(true);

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

  function afterAction(result) {
    setMessage(result);
    load();
    reloadStatuses();
  }

  return (
    <div>
      <h2>My Events</h2>
      <p>
        <button
          type="button"
          className="link"
          aria-expanded={showLegend}
          onClick={() => setShowLegend(!showLegend)}
        >
          {showLegend ? "Hide" : "What do the colours mean?"}
        </button>
      </p>
      {showLegend && <StatusLegend />}
      <Notice message={message} />
      {events.length === 0 && <p className="muted">You have not joined any event yet.</p>}
      <div className="grid">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev}>
            <StudentEventAction
              event={ev}
              registration={statusOf(ev.id)}
              onDone={afterAction}
            />
          </EventCard>
        ))}
      </div>
    </div>
  );
}
