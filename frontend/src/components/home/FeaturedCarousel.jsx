import { useEffect, useState } from "react";
import EventPoster from "./EventPoster";
import { Icon } from "./icons";
import { longDate, niceTime, seatStatus } from "./format";

// Big "ticket" for the next few events. Moves on by itself every 7 seconds (pauses on hover).
export default function FeaturedCarousel({ events, canJoin, onJoin }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = events.length;

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 7000);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;
  const event = events[index % count];
  const status = seatStatus(event);
  const taken = event.capacity - event.seatsRemaining;
  const percent = Math.min(100, Math.round((taken / event.capacity) * 100));

  return (
    <section className="featured" aria-label="Featured events"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="ticket">
        <div className="ticket-art">
          <EventPoster event={event} large />
          <div className="ticket-art-caption">
            <span className="pill pill-dark">{event.category}</span>
            <span>{event.venue}</span>
          </div>
        </div>
        <div className="ticket-stub">
          <p className="eyebrow">Featured</p>
          <h2>{event.title}</h2>
          <p className="stub-date">{longDate(event.eventDate)}</p>
          <p className="muted">Starts {niceTime(event.startTime)}</p>
          <ul className="stub-facts">
            <li><Icon name="pin" />{event.venue}</li>
            <li><Icon name="user" />Organised by {event.organizer}</li>
            <li><Icon name="seat" />{event.seatsRemaining} of {event.capacity} seats left</li>
          </ul>
          <div className="seat-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0}
            aria-valuemax={100} aria-label="Seats taken">
            <span style={{ width: `${percent}%` }} />
          </div>
          {canJoin && (
            <button type="button" className="btn btn-primary btn-block" disabled={status.key === "full"}
              onClick={() => onJoin(event)}>
              {status.key === "full" ? "This event is full" : "Save my seat"}
            </button>
          )}
          <p className="fine-print">Free for AUCA students · sign in with your student account</p>
        </div>
      </div>
      {count > 1 && (
        <div className="carousel-controls">
          <div className="dots">
            {events.map((e, i) => (
              <button key={e.id} type="button" className={i === index % count ? "active" : ""}
                aria-label={`Show ${e.title}`} onClick={() => setIndex(i)} />
            ))}
          </div>
          <div className="arrows">
            <button type="button" aria-label="Previous event" onClick={() => setIndex((index - 1 + count) % count)}>
              <Icon name="left" />
            </button>
            <button type="button" aria-label="Next event" onClick={() => setIndex((index + 1) % count)}>
              <Icon name="right" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
