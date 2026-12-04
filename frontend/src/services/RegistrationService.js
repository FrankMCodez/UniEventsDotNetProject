import { request } from "./api";

// C1/C2 (Mihigo) - registration statuses and organizer join requests.

// Student: [{ eventId, status, checkedIn }] for every event they registered for
export const getMyStatuses = () => request("/api/events/my-statuses");

// Organizer: Pending and Waitlisted students of one event
export const getJoinRequests = (eventId) => request(`/api/events/${eventId}/requests`);
export const approveRequest = (eventId, userId) =>
  request(`/api/events/${eventId}/requests/${userId}/approve`, { method: "POST" });
export const rejectRequest = (eventId, userId) =>
  request(`/api/events/${eventId}/requests/${userId}/reject`, { method: "POST" });
