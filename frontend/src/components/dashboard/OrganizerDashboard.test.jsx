import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import OrganizerDashboard from "./OrganizerDashboard";
import * as DashboardService from "../../services/DashboardService";
import * as EventService from "../../services/EventService";

vi.mock("../../services/DashboardService", () => ({ getOrganizerDashboard: vi.fn() }));
vi.mock("../../services/EventService", () => ({ getAttendees: vi.fn() }));

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

describe("OrganizerDashboard (Uwera D2, Frank redesign)", () => {
  it("shows the KPIs, the next event's seats, check-ins by hour and the most active members", async () => {
    vi.mocked(DashboardService.getOrganizerDashboard).mockResolvedValue({
      totalEvents: 2, eventsByStatus: [{ name: "Approved", count: 2 }], upcomingApproved: 1, totalConfirmed: 60,
      pendingRequests: 2, totalCheckedIn: 2, attendanceRatePercent: 80,
      events: [
        { eventId: 1, title: "Hackathon Night", eventDate: inDays(4), status: "Approved", capacity: 100, confirmed: 40, pending: 2, waitlisted: 0, checkedIn: 0 },
        { eventId: 2, title: "Career Talk", eventDate: inDays(-3), status: "Approved", capacity: 20, confirmed: 20, pending: 0, waitlisted: 3, checkedIn: 2 },
      ],
    });
    vi.mocked(EventService.getAttendees).mockResolvedValue([
      { userId: 1, fullName: "Aline Uwase", checkInTime: "2026-12-04T09:10:00" },
      { userId: 2, fullName: "Eric Mugisha", checkInTime: "2026-12-04T10:05:00" },
    ]);

    render(<OrganizerDashboard user={{ fullName: "Grace Mukamana" }} onNavigate={() => {}} />);
    expect(await screen.findByRole("img", { name: "Seats taken for Hackathon Night: 42 of 100 (42%)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Organizer workspace" })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: /Check-ins per hour/ })).toBeInTheDocument();
    expect(screen.getByText("Aline Uwase")).toBeInTheDocument();
    expect(screen.getByText(/2 join requests for "Hackathon Night"/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Create event" })).toBeInTheDocument();
  });
});
