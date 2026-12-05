import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import StudentEventAction from "./StudentEventAction";
import * as EventService from "../services/EventService";

vi.mock("../services/EventService", () => ({
  joinEvent: vi.fn(),
  leaveEvent: vi.fn(),
}));

const baseEvent = {
  id: 7,
  title: "Career Fair",
  registrationMode: "Open",
  seatsRemaining: 10,
};

describe("StudentEventAction (Mihigo - status on every card, one button)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers Join when not registered and reports the API message", async () => {
    vi.mocked(EventService.joinEvent).mockResolvedValue({
      status: "Confirmed",
      message: "You're in!",
    });
    const onDone = vi.fn();

    render(<StudentEventAction event={baseEvent} registration={null} onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: "Join" }));

    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ type: "ok", text: "You're in!" }));
    expect(EventService.joinEvent).toHaveBeenCalledWith(7);
  });

  it("offers Join waitlist when an event is full", () => {
    render(
      <StudentEventAction
        event={{ ...baseEvent, seatsRemaining: 0 }}
        registration={null}
      />
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Join waitlist" })).toBeInTheDocument();
  });

  it("offers Request to join for an Approval event", () => {
    render(
      <StudentEventAction
        event={{ ...baseEvent, registrationMode: "Approval" }}
        registration={null}
      />
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Request to join" })).toBeInTheDocument();
  });

  it("shows Confirmed badge and only Leave event button", () => {
    render(
      <StudentEventAction
        event={baseEvent}
        registration={{ status: "Confirmed", checkedIn: false }}
      />
    );
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Leave event" })).toBeInTheDocument();
  });

  it("shows Pending approval badge and Cancel request button that calls leaveEvent", async () => {
    vi.mocked(EventService.leaveEvent).mockResolvedValue(null);
    const onDone = vi.fn();

    render(
      <StudentEventAction
        event={baseEvent}
        registration={{ status: "Pending", checkedIn: false }}
        onDone={onDone}
      />
    );
    expect(screen.getByText("Pending approval")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    await waitFor(() =>
      expect(onDone).toHaveBeenCalledWith({ type: "ok", text: "Your request was cancelled." })
    );
    expect(EventService.leaveEvent).toHaveBeenCalledWith(7);
  });

  it("shows Waitlisted badge and only Leave waitlist button", () => {
    render(
      <StudentEventAction
        event={baseEvent}
        registration={{ status: "Waitlisted", checkedIn: false }}
      />
    );
    expect(screen.getByText("Waitlisted")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Leave waitlist" })).toBeInTheDocument();
  });

  it("shows Declined badge and no action button when Rejected", () => {
    render(
      <StudentEventAction
        event={baseEvent}
        registration={{ status: "Rejected", checkedIn: false }}
      />
    );
    expect(screen.getByText("Declined")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows Attended badge and no button after check-in", () => {
    render(
      <StudentEventAction
        event={baseEvent}
        registration={{ status: "Confirmed", checkedIn: true }}
      />
    );
    expect(screen.getByText("Attended")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
