import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import EventCard from "./EventCard";

const event = {
  id: 5, title: "AUCA Career Fair", description: "Meet employers", eventDate: "2026-12-10", startTime: "09:00:00",
  venue: "Main Auditorium", capacity: 200, categoryId: 5, category: "Career", organizer: "Career Office",
  status: "Approved", seatsRemaining: 150, posterUrl: null, registrationMode: "Open",
};

describe("EventCard (Frank - new design)", () => {
  it("shows the key facts and the seats left, and is named by its title", () => {
    render(<EventCard event={event}><button>Join</button></EventCard>);
    expect(screen.getByRole("article", { name: "AUCA Career Fair" })).toBeInTheDocument();
    expect(screen.getByText("Thu 10 Dec 2026 · 9:00 AM")).toBeInTheDocument();
    expect(screen.getByText("Main Auditorium")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Seats taken" })).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByRole("button", { name: "Join" })).toBeInTheDocument();
  });

  it("shows the event status only when the event is not approved", () => {
    const { rerender } = render(<EventCard event={event} />);
    expect(screen.queryByText("Approved")).toBeNull();
    rerender(<EventCard event={{ ...event, status: "Pending" }} />);
    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
  });

  it("says Full when no seats are left", () => {
    render(<EventCard event={{ ...event, seatsRemaining: 0 }} />);
    expect(screen.getByText("Full")).toBeInTheDocument();
  });
});
