import { useEffect, useState } from "react";
import { getCategories, createEvent, updateEvent, uploadPoster } from "../services/EventService";
import Field from "./ui/Field";
import Notice from "./Notice";

const VALID_REGISTRATION_MODES = ["Open", "Approval"];

function initialRegistrationMode(event) {
  return VALID_REGISTRATION_MODES.includes(event?.registrationMode)
    ? event.registrationMode
    : "Open";
}

// Create a new event, or edit one when the "event" prop is given.
// G1 (Frank): every input has a real label (Field), so screen readers and voice control can find it.
// Duplicate-event fix (Mihigo): once createEvent succeeds, savedId is stored in state so retrying a failed
// poster upload reuses savedId without creating a second event or calling updateEvent.
export default function EventForm({ event, onDone }) {
  const editing = Boolean(event);
  const [savedId, setSavedId] = useState(event?.id ?? null);
  const retryingPoster = !editing && savedId !== null;
  const [categories, setCategories] = useState([]);
  const [poster, setPoster] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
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
    setBusy(true);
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

    let id = savedId;

    try {
      if (editing) {
        id = event.id;
        await updateEvent(event.id, body);
      } else if (id === null) {
        id = (await createEvent(body)).id;
        setSavedId(id);
      }
    } catch (err) {
      setMessage({ type: "error", text: err.message });
      setBusy(false);
      return;
    }

    try {
      if (poster) await uploadPoster(id, poster);
      onDone(editing ? "Event updated and sent for approval." : "Event created and sent for approval.");
    } catch (err) {
      setMessage({
        type: "error",
        text: `The event was saved, but the poster could not be uploaded: ${err.message} Choose a valid image and retry poster upload.`,
      });
    } finally {
      setBusy(false);
    }
  }

  const submitLabel = busy
    ? retryingPoster
      ? "Uploading poster…"
      : "Saving…"
    : retryingPoster
      ? "Retry poster upload"
      : editing
        ? "Save changes"
        : "Create event";

  return (
    <div className="panel">
      <h2>{editing ? "Edit event" : "Create event"}</h2>
      {retryingPoster && (
        <p className="muted">
          Your event has already been created (ID #{savedId}). Event details are locked, and only its poster can be retried from this screen.
        </p>
      )}
      {event && <p className="muted">Saving sends the event back to Pending for admin approval.</p>}
      <Notice message={message} />
      <form onSubmit={handleSubmit}>
        <Field label="Title" required>
          <input value={form.title} onChange={change("title")} maxLength={150} disabled={retryingPoster} />
        </Field>
        <Field label="Description" hint="What will happen, who it is for, what to bring." required>
          <textarea value={form.description} onChange={change("description")} rows={4} disabled={retryingPoster} />
        </Field>
        <div className="row">
          <Field label="Date" required>
            <input type="date" value={form.eventDate} onChange={change("eventDate")} disabled={retryingPoster} />
          </Field>
          <Field label="Start time" required>
            <input type="time" value={form.startTime} onChange={change("startTime")} disabled={retryingPoster} />
          </Field>
        </div>
        <Field label="Venue" hint="For example: Main Auditorium, AUCA Church, Sports Ground" required>
          <input value={form.venue} onChange={change("venue")} maxLength={150} disabled={retryingPoster} />
        </Field>
        <div className="row">
          <Field label="Capacity (seats)" required>
            <input type="number" min="1" value={form.capacity} onChange={change("capacity")} disabled={retryingPoster} />
          </Field>
          <Field label="Category" required>
            <select value={form.categoryId} onChange={change("categoryId")} disabled={retryingPoster}>
              <option value="">Choose a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <label htmlFor="event-registration-mode">Registration mode</label>
          <select
            id="event-registration-mode"
            value={form.registrationMode}
            onChange={change("registrationMode")}
            aria-describedby="registration-mode-help"
            disabled={retryingPoster}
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
        <Field label="Poster (optional)" hint="JPG, PNG or WebP, at most 2 MB.">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPoster(e.target.files[0] ?? null)} />
        </Field>
        <div className="actions">
          <button type="submit" disabled={busy}>{submitLabel}</button>
          {event && (
            <button type="button" className="secondary" onClick={() => onDone(null)}>
              Back
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
