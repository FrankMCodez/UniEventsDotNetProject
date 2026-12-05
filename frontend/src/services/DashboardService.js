import { request } from "./api";

// D1-D3 - dashboard numbers. The pages that use them come on Friday.
export const getStudentDashboard = () => request("/api/dashboard/student");
export const getOrganizerDashboard = () => request("/api/dashboard/organizer");
export const getAdminDashboard = () => request("/api/dashboard/admin");

// F2 - read the Server-Timing header of the last request in DevTools > Network > Timing,
// or in code: performance.getEntriesByType("resource").at(-1).serverTiming
export function lastServerTiming() {
  const entries = performance.getEntriesByType?.("resource") ?? [];
  const last = entries.filter((entry) => entry.name.includes("/api/")).at(-1);
  return (last?.serverTiming ?? []).map((t) => ({ name: t.name, description: t.description, ms: t.duration }));
}