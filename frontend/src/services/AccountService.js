import { request } from "./api";

// B3 (Mohammed) - my account and organizer requests.
export const getMe = () => request("/api/me");
export const requestOrganizer = (reason) =>
    request("/api/me/organizer-request", { method: "POST", body: { reason } });

// Admin
export const getOrganizerRequests = () => request("/api/admin/organizer-requests");
export const approveOrganizer = (userId) =>
    request(`/api/admin/organizer-requests/${userId}/approve`, { method: "POST" });
export const rejectOrganizer = (userId) =>
    request(`/api/admin/organizer-requests/${userId}/reject`, { method: "POST" });