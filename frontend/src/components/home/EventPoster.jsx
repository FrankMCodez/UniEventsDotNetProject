import { API_URL } from "../../services/api";
import { Icon, categoryIcon } from "./icons";
import { categoryColour } from "./format";

// The event's poster, or a coloured cover with the category icon when there is no poster yet.
export default function EventPoster({ event, large = false }) {
  if (event.posterUrl) {
    return <img className="poster-img" src={API_URL + event.posterUrl} alt={`Poster for ${event.title}`} />;
  }
  const colour = categoryColour(event.category);
  return (
    <div className={`poster-fallback ${large ? "large" : ""}`}
      style={{ background: `linear-gradient(135deg, ${colour}, #0b1533)` }} role="img"
      aria-label={`${event.category} event: ${event.title}`}>
      <Icon name={categoryIcon(event.category)} size={large ? 64 : 44} />
      {large && <span className="poster-fallback-title">{event.title}</span>}
    </div>
  );
}
