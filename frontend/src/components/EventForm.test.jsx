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
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: "Tech Seminar" } });
  fireEvent.change(screen.getByLabelText(/^Description/), { target: { value: "Talk on APIs" } });
  fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: "2027-05-10" } });
  fireEvent.change(container.querySelector('input[type="time"]'), { target: { value: "14:00" } });
  fireEvent.change(screen.getByLabelText(/^Venue/), { target: { value: "Main Hall" } });
  fireEvent.change(screen.getByLabelText(/^Capacity/), { target: { value: "40" } });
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

  it("uploads the poster after creating an event and does not call uploadPoster when no poster is chosen", async () => {
    const onDone = vi.fn();
    const { container, unmount } = render(<EventForm onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    fillCreateForm(container);
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(EventService.uploadPoster).not.toHaveBeenCalled();

    unmount();
    vi.clearAllMocks();
    vi.mocked(EventService.getCategories).mockResolvedValue(CATEGORIES);
    vi.mocked(EventService.createEvent).mockResolvedValue({ id: 22 });
    vi.mocked(EventService.uploadPoster).mockResolvedValue({ posterUrl: "/posters/ok.png" });

    const onDoneWithPoster = vi.fn();
    const view2 = render(<EventForm onDone={onDoneWithPoster} />);
    await screen.findByRole("option", { name: "Academic" });

    fillCreateForm(view2.container);
    const file = new File(["img"], "banner.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/^Poster/), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => expect(onDoneWithPoster).toHaveBeenCalledTimes(1));
    expect(EventService.createEvent).toHaveBeenCalledTimes(1);
    expect(EventService.uploadPoster).toHaveBeenCalledWith(22, file);
  });

  it("does not create a duplicate event when poster upload fails and reuses the saved ID on retry without calling updateEvent", async () => {
    vi.mocked(EventService.createEvent).mockResolvedValue({ id: 9 });
    vi.mocked(EventService.uploadPoster)
      .mockRejectedValueOnce(new Error("Poster is too big."))
      .mockResolvedValueOnce({ posterUrl: "/posters/fixed.png" });
    const onDone = vi.fn();

    const { container } = render(<EventForm onDone={onDone} />);
    await screen.findByRole("option", { name: "Academic" });

    fillCreateForm(container);
    const badFile = new File(["bad"], "huge.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/^Poster/), { target: { files: [badFile] } });
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    expect(
      await screen.findByText(/The event was saved, but the poster could not be uploaded: Poster is too big\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Your event has already been created \(ID #9\)\. Event details are locked, and only its poster can be retried from this screen\./)
    ).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(EventService.createEvent).toHaveBeenCalledTimes(1);
    expect(EventService.updateEvent).not.toHaveBeenCalled();

    expect(screen.getByLabelText(/^Title/)).toBeDisabled();
    expect(screen.getByLabelText(/^Description/)).toBeDisabled();
    expect(container.querySelector('input[type="date"]')).toBeDisabled();
    expect(container.querySelector('input[type="time"]')).toBeDisabled();
    expect(screen.getByLabelText(/^Venue/)).toBeDisabled();
    expect(screen.getByLabelText(/^Capacity/)).toBeDisabled();
    expect(container.querySelectorAll("select")[0]).toBeDisabled();
    expect(screen.getByLabelText(/registration mode/i)).toBeDisabled();

    const posterInput = screen.getByLabelText(/^Poster/);
    expect(posterInput).not.toBeDisabled();

    const retryButton = screen.getByRole("button", { name: "Retry poster upload" });
    expect(retryButton).not.toBeDisabled();
    const goodFile = new File(["ok"], "poster.png", { type: "image/png" });
    fireEvent.change(posterInput, { target: { files: [goodFile] } });
    fireEvent.click(retryButton);

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(onDone).toHaveBeenCalledWith("Event created and sent for approval.");
    expect(EventService.createEvent).toHaveBeenCalledTimes(1);
    expect(EventService.updateEvent).not.toHaveBeenCalled();
    expect(EventService.uploadPoster).toHaveBeenNthCalledWith(1, 9, badFile);
    expect(EventService.uploadPoster).toHaveBeenNthCalledWith(2, 9, goodFile);
  });
});
