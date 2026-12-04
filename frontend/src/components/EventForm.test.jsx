import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import EventForm from "./EventForm";
import * as EventService from "../services/EventService";

vi.mock("../services/EventService", () => ({
  getCategories: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  uploadPoster: vi.fn(),
}));

const CATEGORIES = [
  { id: 1, name: "Academic" },
  { id: 2, name: "Sports" },
];

function fillCreateForm(container) {
  fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "Tech Seminar" } });
  fireEvent.change(screen.getByPlaceholderText("Description"), { target: { value: "Talk on APIs" } });
  fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: "2027-05-10" } });
  fireEvent.change(container.querySelector('input[type="time"]'), { target: { value: "14:00" } });
  fireEvent.change(screen.getByPlaceholderText("Venue"), { target: { value: "Main Hall" } });
  fireEvent.change(screen.getByPlaceholderText("Capacity"), { target: { value: "40" } });
  const selects = container.querySelectorAll("select");
  fireEvent.change(selects[0], { target: { value: "1" } });
}

describe("EventForm (Mihigo - C1 registrationMode)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(EventService.getCategories).mockResolvedValue(CATEGORIES);
    vi.mocked(EventService.createEvent).mockResolvedValue({ id: 10 });
    vi.mocked(EventService.updateEvent).mockResolvedValue(null);
    vi.mocked(EventService.uploadPoster).mockResolvedValue({ posterUrl: "/posters/p.png" });
  });

  it("defaults registrationMode to Open when creating a new event", async () => {
    render(<EventForm onDone={vi.fn()} />);
    await screen.findByRole("option", { name: "Academic" });

    const modeSelect = screen.getByLabelText(/registration mode/i);
    expect(modeSelect).toHaveValue("Open");
    expect(screen.getByText(/instant registration/i)).toBeInTheDocument();
  });

  it("allows selecting Approval and submits registrationMode: 'Approval' when creating", async () => {
    const onDone = vi.fn();
    const { container } = render(<EventForm onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    fillCreateForm(container);
    const modeSelect = screen.getByLabelText(/registration mode/i);
    fireEvent.change(modeSelect, { target: { value: "Approval" } });
    expect(modeSelect).toHaveValue("Approval");

    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => {
      expect(EventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Tech Seminar",
          registrationMode: "Approval",
        })
      );
    });
    expect(onDone).toHaveBeenCalledWith("Event created and sent for approval.");
  });

  it("submits registrationMode: 'Open' by default when creating a new event", async () => {
    const onDone = vi.fn();
    const { container } = render(<EventForm onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    fillCreateForm(container);
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => {
      expect(EventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Tech Seminar",
          registrationMode: "Open",
        })
      );
    });
    expect(onDone).toHaveBeenCalledWith("Event created and sent for approval.");
  });

  it("initially displays Approval and preserves it when saving an Approval-mode event", async () => {
    const onDone = vi.fn();
    const existingEvent = {
      id: 7,
      title: "Club Elections",
      description: "Vote for club officers",
      eventDate: "2027-06-15",
      startTime: "10:30:00",
      venue: "Auditorium",
      capacity: 100,
      categoryId: 1,
      registrationMode: "Approval",
    };

    render(<EventForm event={existingEvent} onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    const modeSelect = screen.getByLabelText(/registration mode/i);
    expect(modeSelect).toHaveValue("Approval");

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(EventService.updateEvent).toHaveBeenCalledWith(
        7,
        expect.objectContaining({
          title: "Club Elections",
          registrationMode: "Approval",
        })
      );
    });
    expect(onDone).toHaveBeenCalledWith("Event updated and sent for approval.");
  });

  it("preserves Open when editing an Open-mode event", async () => {
    const onDone = vi.fn();
    const existingEvent = {
      id: 8,
      title: "Coding Night",
      description: "Open coding session",
      eventDate: "2027-06-20",
      startTime: "17:00:00",
      venue: "Lab 2",
      capacity: 30,
      categoryId: 1,
      registrationMode: "Open",
    };

    render(<EventForm event={existingEvent} onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    expect(screen.getByLabelText(/registration mode/i)).toHaveValue("Open");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(EventService.updateEvent).toHaveBeenCalledWith(
        8,
        expect.objectContaining({
          registrationMode: "Open",
        })
      );
    });
  });

  it("falls back to Open if an existing event has no valid registrationMode", async () => {
    const existingEvent = {
      id: 9,
      title: "Legacy Event",
      description: "Created before registrationMode",
      eventDate: "2027-06-25",
      startTime: "09:00:00",
      venue: "Room 101",
      capacity: 25,
      categoryId: 1,
    };

    render(<EventForm event={existingEvent} onDone={vi.fn()} />);
    await screen.findByRole("option", { name: "Academic" });

    expect(screen.getByLabelText(/registration mode/i)).toHaveValue("Open");
  });

  it("submits the newly selected mode when changed while editing", async () => {
    const onDone = vi.fn();
    const existingEvent = {
      id: 11,
      title: "Workshop",
      description: "Hands-on session",
      eventDate: "2027-07-01",
      startTime: "13:00:00",
      venue: "Hall B",
      capacity: 50,
      categoryId: 1,
      registrationMode: "Open",
    };

    render(<EventForm event={existingEvent} onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    const modeSelect = screen.getByLabelText(/registration mode/i);
    expect(modeSelect).toHaveValue("Open");
    fireEvent.change(modeSelect, { target: { value: "Approval" } });
    expect(modeSelect).toHaveValue("Approval");

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(EventService.updateEvent).toHaveBeenCalledWith(
        11,
        expect.objectContaining({
          registrationMode: "Approval",
        })
      );
    });
    expect(onDone).toHaveBeenCalledWith("Event updated and sent for approval.");
  });
});
