import EventPoster from "./EventPoster";
import { Icon } from "./icons";
import { dateParts, niceTime, seatStatus } from "./format";

// One card in the "Happening soon" grid.
export default function EventTile({ event, canJoin, onJoin }) {
  const date = dateParts(event.eventDate);
  const status = seatStatus(event);
  return (
    <article className="tile">
      <div className="tile-media">
        <EventPoster event={event} />
        <div className="date-badge" aria-hidden="true">
          <span>{date.weekday}</span>
          <strong>{date.day}</strong>
          <span>{date.month}</span>
        </div>
        <span className="pill">{event.category}</span>
      </div>
      <div className="tile-body">
        <h3>{event.title}</h3>
        <p className="meta"><Icon name="pin" size={15} />{event.venue}</p>
        <p className="meta"><Icon name="clock" size={15} />{niceTime(event.startTime)}</p>
        <p className={`status ${status.key}`}>
          <span className="dot" />{status.label}
          <span className="seats">· {event.seatsRemaining} of {event.capacity} seats</span>
        </p>
      </div>
      <div className="tile-foot">
        <span>{date.weekday} {date.day} {date.month}</span>
        {canJoin && (
          <button type="button" className="btn btn-soft" disabled={status.key === "full"}
            onClick={() => onJoin(event)} aria-label={`Join ${event.title}`}>
            {status.key === "full" ? "Full" : "Join"}
          </button>
        )}
      </div>
    </article>
  );
}
