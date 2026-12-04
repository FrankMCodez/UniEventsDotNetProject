import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminDashboard from "./AdminDashboard";
import * as DashboardService from "../../services/DashboardService";

vi.mock("../../services/DashboardService", () => ({ getAdminDashboard: vi.fn() }));

describe("AdminDashboard (Uwera - D3)", () => {
  it("shows the platform numbers, the 7-day chart and the latest activity", async () => {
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
    render(<AdminDashboard />);
    expect(await screen.findByText("Events waiting for approval")).toBeInTheDocument();
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByText("21")).toBeInTheDocument(); // registrations this week
    expect(screen.getByRole("img", { name: /Registrations per day/ })).toBeInTheDocument();
    expect(screen.getByText("EventApproved")).toBeInTheDocument();
  });
});