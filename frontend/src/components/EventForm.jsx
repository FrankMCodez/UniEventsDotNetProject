import { useEffect, useState } from "react";
import { getCategories, createEvent, updateEvent, uploadPoster } from "../services/EventService";
import Notice from "./Notice";

const VALID_REGISTRATION_MODES = ["Open", "Approval"];

function initialRegistrationMode(event) {
  return VALID_REGISTRATION_MODES.includes(event?.registrationMode)
    ? event.registrationMode
    : "Open";
}

// Create a new event, or edit one when the "event" prop is given.
export default function EventForm({ event, onDone }) {
  const editing = Boolean(event);
  const [categories, setCategories] = useState([]);
  const [poster, setPoster] = useState(null);
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState({
    title: event?.title ?? "",
    description: event?.description ?? "",
    eventDate: event?.eventDate ?? "",
    startTime: event ? event.startTime.slice(0, 5) : "",
    venue: event?.venue ?? "",
    capacity: event?.capacity ?? "",
    categoryId: event?.categoryId ?? "",
    registrationMode: initialRegistrationMode(event),
  });

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  function change(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    const body = {
      title: form.title,
      description: form.description,
      eventDate: form.eventDate,
      startTime: form.startTime.length === 5 ? form.startTime + ":00" : form.startTime,
      venue: form.venue,
      capacity: Number(form.capacity),
      categoryId: Number(form.categoryId),
      registrationMode: form.registrationMode,
    };
    try {
      let id = event?.id;
      if (editing) await updateEvent(id, body);
      else id = (await createEvent(body)).id;
      if (poster) await uploadPoster(id, poster);
      onDone(editing ? "Event updated and sent for approval." : "Event created and sent for approval.");
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="panel">
      <h2>{editing ? "Edit event" : "Create event"}</h2>
      {editing && <p className="muted">Saving sends the event back to Pending for admin approval.</p>}
      <Notice message={message} />
      <form onSubmit={handleSubmit}>
        <input placeholder="Title" value={form.title} onChange={change("title")} required maxLength={150} />
        <textarea
          placeholder="Description"
          value={form.description}
          onChange={change("description")}
          required
          rows={4}
        />
        <div className="row">
          <input type="date" value={form.eventDate} onChange={change("eventDate")} required />
          <input type="time" value={form.startTime} onChange={change("startTime")} required />
        </div>
        <input placeholder="Venue" value={form.venue} onChange={change("venue")} required maxLength={150} />
        <div className="row">
          <input
            type="number"
            min="1"
            placeholder="Capacity"
            value={form.capacity}
            onChange={change("capacity")}
            required
          />
          <select value={form.categoryId} onChange={change("categoryId")} required>
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="event-registration-mode">Registration mode</label>
          <select
            id="event-registration-mode"
            value={form.registrationMode}
            onChange={change("registrationMode")}
            aria-describedby="registration-mode-help"
          >
            <option value="Open">
              Open — students can join immediately while seats are available
            </option>
            <option value="Approval">
              Approval — students must request to join, and the organizer must approve their requests
            </option>
          </select>
          <small id="registration-mode-help" className="muted">
            Choose Open for instant registration, or Approval to review and approve student requests.
          </small>
        </div>
        <label className="muted">
          Poster (optional, JPG, PNG or WebP, max 2 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPoster(e.target.files[0] ?? null)} />
        </label>
        <div className="actions">
          <button type="submit">{editing ? "Save changes" : "Create event"}</button>
          {editing && (
            <button type="button" className="secondary" onClick={() => onDone(null)}>
              Back
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
