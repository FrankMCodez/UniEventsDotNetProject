import EventPoster from "./home/EventPoster";
import { Icon } from "./home/icons";
import { dateParts, longDate, niceTime } from "./home/format";
import "./EventCard.css";

// New event card (Frank, G3/G4): poster with date badge and category, the key facts with icons,
// a seats bar, and the buttons at the bottom. Same props as before, so every page keeps working:
//   event    - EventDetails from the API
//   extra    - optional content under the details (reject reason, join requests, check-in...)
//   children - the buttons
// The event status (Pending, Rejected, Cancelled) is shown only when it is not "Approved".
// It uses the .badge styles from index.css; after Mihigo's StatusBadge is merged it can switch to
//   <StatusBadge status={event.status} kind="event" />
const STATUS_LABELS = { Pending: "Awaiting approval", Rejected: "Rejected", Cancelled: "Cancelled" };

export default function EventCard({ event, extra, children }) {
  const date = dateParts(event.eventDate);
  const taken = Math.max(0, event.capacity - event.seatsRemaining);
  const percent = event.capacity ? Math.min(100, Math.round((taken / event.capacity) * 100)) : 0;
  const full = event.seatsRemaining <= 0;

  return (
    <article className="event-card" aria-labelledby={`event-${event.id}-title`}>
      <div className="event-card-media">
        <EventPoster event={event} />
        <div className="event-card-date" aria-hidden="true">
          <span>{date.weekday}</span>
          <strong>{date.day}</strong>
          <span>{date.month}</span>
        </div>
        <span className="event-card-category">{event.category}</span>
      </div>

      <div className="event-card-body">
        <div className="event-card-heading">
          <h3 id={`event-${event.id}-title`}>{event.title}</h3>
          {event.status !== "Approved" && (
            <span className={`badge ${event.status.toLowerCase()}`}>{STATUS_LABELS[event.status] ?? event.status}</span>
          )}
        </div>
        <ul className="event-card-facts">
          <li><Icon name="calendar" size={16} />{longDate(event.eventDate)} · {niceTime(event.startTime)}</li>
          <li><Icon name="pin" size={16} />{event.venue}</li>
          <li><Icon name="user" size={16} />by {event.organizer}</li>
        </ul>
        {event.description && <p className="event-card-description">{event.description}</p>}
        <div className="event-card-seats">
          <div className="event-card-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
            aria-label="Seats taken">
            <span style={{ width: `${percent}%` }} className={full ? "full" : undefined} />
          </div>
          <span className={full ? "seats-full" : undefined}>
            {full ? "Full" : <><strong>{event.seatsRemaining}</strong> of {event.capacity} seats left</>}
          </span>
        </div>
        {extra}
      </div>

      {children && <div className="event-card-actions">{children}</div>}
    </article>
  );
}
