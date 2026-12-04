import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import JoinRequests from "./JoinRequests";
import * as RegistrationService from "../services/RegistrationService";

vi.mock("../services/RegistrationService", () => ({
  getJoinRequests: vi.fn(),
  approveRequest: vi.fn(),
  rejectRequest: vi.fn(),
}));

const requests = [
  {
    userId: 3,
    fullName: "Aline Uwase",
    email: "aline@auca.ac.rw",
    status: "Pending",
    registeredAt: "2026-12-04T08:00:00Z",
  },
  {
    userId: 4,
    fullName: "Eric Mugisha",
    email: "eric@auca.ac.rw",
    status: "Waitlisted",
    registeredAt: "2026-12-04T09:00:00Z",
  },
];

describe("JoinRequests (Mihigo - C1 organizer join requests)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(RegistrationService.getJoinRequests).mockResolvedValue(requests);
  });

  it("lists pending and waitlisted students; only pending ones get Approve/Reject", async () => {
    render(<JoinRequests eventId={9} />);
    expect(await screen.findByText("1 waiting for your decision · 1 on the waitlist")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Aline Uwase")).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Reject" })).toBeInTheDocument();

    expect(within(rows[2]).getByText("Eric Mugisha")).toBeInTheDocument();
    expect(within(rows[2]).queryByRole("button")).toBeNull();
  });

  it("approves a request, refreshes list, and notifies parent", async () => {
    vi.mocked(RegistrationService.approveRequest).mockResolvedValue(null);
    const onChanged = vi.fn();

    render(<JoinRequests eventId={9} onChanged={onChanged} />);
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

    expect(await screen.findByText("Aline Uwase: seat confirmed.")).toBeInTheDocument();
    expect(RegistrationService.approveRequest).toHaveBeenCalledWith(9, 3);
    expect(RegistrationService.getJoinRequests).toHaveBeenCalledTimes(2);
    expect(onChanged).toHaveBeenCalled();
  });

  it("rejects a request, refreshes list, and notifies parent", async () => {
    vi.mocked(RegistrationService.rejectRequest).mockResolvedValue(null);
    const onChanged = vi.fn();

    render(<JoinRequests eventId={9} onChanged={onChanged} />);
    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));

    expect(await screen.findByText("Aline Uwase: request declined.")).toBeInTheDocument();
    expect(RegistrationService.rejectRequest).toHaveBeenCalledWith(9, 3);
    expect(RegistrationService.getJoinRequests).toHaveBeenCalledTimes(2);
    expect(onChanged).toHaveBeenCalled();
  });
});
