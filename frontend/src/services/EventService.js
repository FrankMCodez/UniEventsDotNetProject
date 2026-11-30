import { request } from "./api";

export const getCategories = () => request("/api/categories");

// Feed with optional search and filters
export function getEvents({ keyword, categoryId, date } = {}) {
  const query = new URLSearchParams();
  if (keyword) query.set("keyword", keyword);
  if (categoryId) query.set("categoryId", categoryId);
  if (date) query.set("date", date);
  const text = query.toString();
  return request(`/api/events${text ? "?" + text : ""}`);
}

// Student
export const getMyEvents = () => request("/api/events/my-events");
export const joinEvent = (id) => request(`/api/events/${id}/join`, { method: "POST" });
export const leaveEvent = (id) => request(`/api/events/${id}/leave`, { method: "POST" });

// Organizer
export const getOrganizedEvents = () => request("/api/events/organized");
export const createEvent = (event) => request("/api/events", { method: "POST", body: event });
export const updateEvent = (id, event) => request(`/api/events/${id}`, { method: "PUT", body: event });
export const cancelEvent = (id) => request(`/api/events/${id}/cancel`, { method: "POST" });
export const getAttendees = (id) => request(`/api/events/${id}/attendees`);
export const checkIn = (id, userId) =>
  request(`/api/events/${id}/attendees/${userId}/check-in`, { method: "POST" });

// The form field name must be "poster"
export function uploadPoster(id, file) {
  const form = new FormData();
  form.append("poster", file);
  return request(`/api/events/${id}/poster`, { method: "POST", form });
}
