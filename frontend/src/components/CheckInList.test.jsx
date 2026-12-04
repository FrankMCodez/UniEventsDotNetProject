import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CheckInList from "./CheckInList";
import * as EventService from "../services/EventService";

vi.mock("../services/EventService", () => ({
  getAttendees: vi.fn(),
  checkIn: vi.fn(),
}));

const initialData = {
  count: 2,
  attendees: [
    { userId: 10, fullName: "Alice Keza", registeredAt: "2026-12-04T08:00:00Z", checkInTime: null },
    {
      userId: 11,
      fullName: "Bob Habimana",
      registeredAt: "2026-12-04T08:15:00Z",
      checkInTime: "2026-12-04T09:00:00Z",
    },
  ],
};

const updatedData = {
  count: 2,
  attendees: [
    {
      userId: 10,
      fullName: "Alice Keza",
      registeredAt: "2026-12-04T08:00:00Z",
      checkInTime: "2026-12-04T09:10:00Z",
    },
    initialData.attendees[1],
  ],
};

describe("CheckInList (Mihigo - C3 check-in screen)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(EventService.getAttendees).mockResolvedValue(initialData);
  });

  it("displays registered, present, and absent counts, Attended badge, and filters by name", async () => {
    render(<CheckInList eventId={5} />);

    expect(await screen.findByText(/confirmed students are present/i)).toHaveTextContent(
      "1 of 2 confirmed students are present (1 absent)."
    );
    expect(screen.getByText("Attended")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Check in" })).toHaveLength(1);

    fireEvent.change(screen.getByLabelText("Find a student by name"), { target: { value: "Alice" } });
    expect(screen.getByText("Alice Keza")).toBeInTheDocument();
    expect(screen.queryByText("Bob Habimana")).toBeNull();
  });

  it("checks in an attendee and refreshes attendance counts and badge", async () => {
    vi.mocked(EventService.checkIn).mockResolvedValue(null);
    vi.mocked(EventService.getAttendees)
      .mockResolvedValueOnce(initialData)
      .mockResolvedValueOnce(updatedData);

    render(<CheckInList eventId={5} />);
    fireEvent.click(await screen.findByRole("button", { name: "Check in" }));

    expect(await screen.findByText("Alice Keza is checked in.")).toBeInTheDocument();
    expect(EventService.checkIn).toHaveBeenCalledWith(5, 10);
    expect(await screen.findByText(/confirmed students are present/i)).toHaveTextContent(
      "2 of 2 confirmed students are present (0 absent)."
    );
    expect(screen.queryByRole("button", { name: "Check in" })).toBeNull();
    expect(screen.getAllByText("Attended")).toHaveLength(2);
  });
});
