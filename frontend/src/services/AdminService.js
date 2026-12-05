import { request } from "./api";

export const getPendingEvents = () => request("/api/admin/events/pending");
export const approveEvent = (id) => request(`/api/admin/events/${id}/approve`, { method: "POST" });
export const rejectEvent = (id, reason) =>
  request(`/api/admin/events/${id}/reject`, { method: "POST", body: { reason } });

export const getUsers = () => request("/api/admin/users");
export const updateUser = (id, role, isActive) =>
  request(`/api/admin/users/${id}`, { method: "PUT", body: { role, isActive } });

export const addCategory = (name) => request("/api/categories", { method: "POST", body: { name } });
export const renameCategory = (id, name) =>
  request(`/api/categories/${id}`, { method: "PUT", body: { name } });
export const deleteCategory = (id) => request(`/api/categories/${id}`, { method: "DELETE" });

export const getReport = () => request("/api/admin/reports");

// E5 (Uwera) - activity log, newest first: { items, total, page, pageSize, totalPages }
export function getActivity({ action = "", page = 1, pageSize = 20 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (action) query.set("action", action);
  return request(`/api/admin/activity?${query}`);
}
