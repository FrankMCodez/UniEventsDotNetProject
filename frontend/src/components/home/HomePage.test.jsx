import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HomePage from "./HomePage";
import * as EventService from "../../services/EventService";

vi.mock("../../services/EventService", () => ({
  getEvents: vi.fn(),
  getCategories: vi.fn(),
  joinEvent: vi.fn(),
}));

const sampleEvents = [
  {
    id: 1, title: "Career Fair 2026", description: "Meet employers", eventDate: "2026-12-10", startTime: "09:00:00",
    venue: "Main Auditorium", capacity: 200, categoryId: 5, category: "Career", organizer: "Career Office",
    status: "Approved", seatsRemaining: 150, posterUrl: null
  },
  {
    id: 2, title: "Sabbath Vespers", description: "Worship evening", eventDate: "2026-12-04", startTime: "18:00:00",
    venue: "AUCA Church", capacity: 50, categoryId: 3, category: "Spiritual", organizer: "Chaplaincy",
    status: "Approved", seatsRemaining: 0, posterUrl: null
  },
];

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(EventService.getEvents).mockResolvedValue(sampleEvents);
    vi.mocked(EventService.getCategories).mockResolvedValue([{ id: 3, name: "Spiritual" }, { id: 5, name: "Career" }]);
  });

  it("welcomes visitors and lists upcoming AUCA events", async () => {
    render(<HomePage user={null} onSignIn={() => { }} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("What's happening on campus?");
    expect((await screen.findAllByText("Career Fair 2026")).length).toBeGreaterThan(0);
    expect(await screen.findByRole("button", { name: "Career" })).toBeInTheDocument();
  });

  it("asks a visitor to sign in before joining", async () => {
    const onSignIn = vi.fn();
    render(<HomePage user={null} onSignIn={onSignIn} />);
    fireEvent.click(await screen.findByRole("button", { name: "Join Career Fair 2026" }));
    expect(onSignIn).toHaveBeenCalledWith(
      expect.stringContaining("Career Fair 2026"),
      expect.objectContaining({ id: 1, title: "Career Fair 2026" })
    );
    expect(EventService.joinEvent).not.toHaveBeenCalled();

  });

  it("disables joining a full event", async () => {
    render(<HomePage user={null} onSignIn={() => { }} />);
    expect(await screen.findByRole("button", { name: "Join Sabbath Vespers" })).toBeDisabled();
  });

  it("shows a friendly message when the API cannot be reached", async () => {
    vi.mocked(EventService.getEvents).mockRejectedValue(new Error("Cannot reach the API."));
    render(<HomePage user={null} onSignIn={() => { }} />);
    expect(await screen.findByText("Events can't be loaded right now")).toBeInTheDocument();
  });
});
