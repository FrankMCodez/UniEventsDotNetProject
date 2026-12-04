import { API_URL } from "../services/api";
import StatusBadge from "./ui/StatusBadge";

// Shows one event. "extra" is optional content under the details, "children" are the buttons.
export default function EventCard({ event, extra, children }) {
  return (
    <div className="card">
      {event.posterUrl ? (
        <img className="poster" src={API_URL + event.posterUrl} alt={event.title} />
      ) : (
        <div className="poster placeholder">No poster</div>
      )}
      <div className="card-body">
        <h3>{event.title}</h3>
        <StatusBadge status={event.status} kind="event" />
        <p className="muted">
          {event.category} · by {event.organizer}
        </p>
        <p>
          {event.eventDate} at {event.startTime.slice(0, 5)} · {event.venue}
        </p>
        <p>{event.description}</p>
        <p>
          <strong>{event.seatsRemaining}</strong> of {event.capacity} seats left
        </p>
        {extra}
        <div className="actions">{children}</div>
      </div>
    </div>
  );
}
