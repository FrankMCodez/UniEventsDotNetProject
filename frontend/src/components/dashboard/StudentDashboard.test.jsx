import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import StudentDashboard, { calendarFile } from "./StudentDashboard";
import * as DashboardService from "../../services/DashboardService";
import * as EventService from "../../services/EventService";
import * as RegistrationService from "../../services/RegistrationService";

vi.mock("../../services/DashboardService", () => ({ getStudentDashboard: vi.fn() }));
vi.mock("../../services/EventService", () => ({ getMyEvents: vi.fn(), getEventPage: vi.fn(), joinEvent: vi.fn() }));
vi.mock("../../services/RegistrationService", () => ({ getMyStatuses: vi.fn() }));

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const event = (id, title, days, extra = {}) => ({ id, title, eventDate: inDays(days), startTime: "18:00:00", venue: "Main Hall",
  organizer: "Rwanda Tech Club", category: "Academic", seatsRemaining: 10, registrationMode: "Open", ...extra });

describe("StudentDashboard (Uwera D1, Frank redesign)", () => {
  it("greets the student, shows the next ticket, the goal, recommendations and registrations", async () => {
    const next = event(1, "Hackathon Night", 2);
    vi.mocked(DashboardService.getStudentDashboard).mockResolvedValue({
      confirmed: 1, pending: 0, waitlisted: 0, attended: 7, nextEvent: next, upcoming: [next],
    });
    vi.mocked(EventService.getMyEvents).mockResolvedValue([next]);
    vi.mocked(RegistrationService.getMyStatuses).mockResolvedValue([{ eventId: 1, status: "Confirmed", checkedIn: false }]);
    vi.mocked(EventService.getEventPage).mockResolvedValue({ items: [next, event(2, "AI Study Jam", 9, { category: "Career", seatsRemaining: 0 })] });
    vi.mocked(EventService.joinEvent).mockResolvedValue({ status: "Waitlisted", message: "You are on the waitlist." });

    render(<StudentDashboard user={{ id: 5, fullName: "Aline Uwase" }} onNavigate={() => {}} />);
    expect(await screen.findByText("You have 1 event this week")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hi, Aline" })).toBeInTheDocument();
    expect(screen.getAllByText("Hackathon Night").length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "Events attended: 7 of 10 (70%)" })).toBeInTheDocument();
    expect(await screen.findByText("AI Study Jam")).toBeInTheDocument(); // recommended, not joined yet
    fireEvent.click(screen.getByRole("button", { name: "Join waitlist" }));
    expect(await screen.findByText("You are on the waitlist.")).toBeInTheDocument();
  });

  it("builds a calendar file for the event", () => {
    const ics = calendarFile({ id: 9, title: "Vespers", eventDate: "2026-12-11", startTime: "18:00:00", venue: "AUCA Church", organizer: "Chaplaincy" });
    expect(ics).toContain("DTSTART:20261211T180000");
    expect(ics).toContain("DTEND:20261211T200000");
    expect(ics).toContain("SUMMARY:Vespers");
  });
});
