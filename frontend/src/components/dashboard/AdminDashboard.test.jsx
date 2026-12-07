import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminDashboard from "./AdminDashboard";
import * as DashboardService from "../../services/DashboardService";
import * as AdminService from "../../services/AdminService";
import * as AccountService from "../../services/AccountService";
import * as EventService from "../../services/EventService";

vi.mock("../../services/DashboardService", () => ({ getAdminDashboard: vi.fn() }));
vi.mock("../../services/AdminService", () => ({ getReport: vi.fn(), getActivity: vi.fn() }));
vi.mock("../../services/AccountService", () => ({ getOrganizerRequests: vi.fn() }));
vi.mock("../../services/EventService", () => ({ getEventPage: vi.fn() }));

describe("AdminDashboard (Uwera D3, Frank redesign)", () => {
  it("shows the platform numbers, top events, the 7-day chart, requests and the latest activity", async () => {
    vi.mocked(DashboardService.getAdminDashboard).mockResolvedValue({
      totalUsers: 40, inactiveUsers: 2,
      usersByRole: [{ name: "Student", count: 35 }, { name: "Organizer", count: 4 }, { name: "Admin", count: 1 }],
      eventsByStatus: [{ name: "Approved", count: 9 }, { name: "Pending", count: 3 }],
      pendingApprovals: 3,
      registrationsLast7Days: [
        { day: "2026-11-28", count: 1 }, { day: "2026-11-29", count: 0 }, { day: "2026-11-30", count: 4 },
        { day: "2026-12-01", count: 2 }, { day: "2026-12-02", count: 6 }, { day: "2026-12-03", count: 3 },
        { day: "2026-12-04", count: 5 },
      ],
      recentActivity: [{ id: 1, createdAt: "2026-12-04T08:00:00Z", action: "EventApproved", userName: "Admin User", details: null }],
    });
    vi.mocked(AdminService.getReport).mockResolvedValue({
      totalEvents: 2, totalRegistrations: 120, totalAttended: 90,
      events: [{ eventId: 1, title: "Career Fair", registrations: 80 }, { eventId: 2, title: "Vespers", registrations: 40 }],
    });
    vi.mocked(AdminService.getActivity).mockResolvedValue({ items: [{ createdAt: new Date().toISOString() }] });
    vi.mocked(AccountService.getOrganizerRequests).mockResolvedValue([
      { userId: 7, fullName: "Eric Mugisha", reason: "Coding Club", requestedAt: new Date().toISOString() },
    ]);
    vi.mocked(EventService.getEventPage).mockResolvedValue({ items: [] });

    render(<AdminDashboard onNavigate={() => {}} />);
    expect(await screen.findByText("Pending approvals")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Admin overview" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Registrations per day/ })).toBeInTheDocument();
    expect(screen.getByText(/EventApproved/)).toBeInTheDocument();
    expect(await screen.findByText("Eric Mugisha")).toBeInTheDocument();
    expect(screen.getByText("Career Fair")).toBeInTheDocument(); // top event
    expect(screen.getByRole("img", { name: "Checked in: 90 of 120 (75%)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review requests (4)" })).toBeInTheDocument();
  });
});
