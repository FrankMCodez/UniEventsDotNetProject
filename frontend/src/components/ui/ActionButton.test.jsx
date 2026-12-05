import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ActionButton, { ACTIONS, nextStudentAction } from "./ActionButton";

describe("ActionButton (Mihigo - C4 one button per action)", () => {
  it("renders normal label with type='button' by default", () => {
    render(<ActionButton onClick={() => {}}>Join</ActionButton>);
    const button = screen.getByRole("button", { name: "Join" });

    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "false");
  });

  it("supports custom type and variants (secondary, danger, link)", () => {
    const { rerender } = render(
      <ActionButton variant="secondary" type="submit">
        Save
      </ActionButton>
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "action-button",
      "action-secondary",
      "action-btn",
      "secondary"
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit");

    rerender(<ActionButton variant="danger">Leave</ActionButton>);
    expect(screen.getByRole("button", { name: "Leave" })).toHaveClass(
      "action-button",
      "action-danger",
      "action-btn",
      "danger"
    );
  });

  it("renders predefined action labels and ignores a second click while working", async () => {
    let finish;
    const onClick = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    render(<ActionButton action="join" onClick={onClick} />);

    fireEvent.click(screen.getByRole("button", { name: "Join" }));
    const busy = await screen.findByRole("button", { name: "Joining…" });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");

    fireEvent.click(busy);
    expect(onClick).toHaveBeenCalledTimes(1);

    finish();
    expect(await screen.findByRole("button", { name: "Join" })).toBeEnabled();
  });

  it("disables itself, sets aria-busy='true', shows workingLabel while running, and restores after success", async () => {
    let resolveAction;
    const action = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveAction = resolve;
        })
    );

    render(
      <ActionButton onClick={action} workingLabel="Joining...">
        Join
      </ActionButton>
    );

    const button = screen.getByRole("button", { name: "Join" });
    fireEvent.click(button);

    expect(action).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveTextContent("Joining...");

    resolveAction();

    await waitFor(() => {
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute("aria-busy", "false");
      expect(button).toHaveTextContent("Join");
    });
  });

  it("restores normal state after an error and notifies onError if provided", async () => {
    const error = new Error("Server error");
    const action = vi.fn().mockRejectedValueOnce(error);
    const onError = vi.fn();

    render(
      <ActionButton onClick={action} onError={onError} workingLabel="Leaving...">
        Leave
      </ActionButton>
    );

    const button = screen.getByRole("button", { name: "Leave" });
    fireEvent.click(button);

    await waitFor(() => {
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute("aria-busy", "false");
      expect(button).toHaveTextContent("Leave");
    });
    expect(onError).toHaveBeenCalledWith(error);
  });

  it("respects disabled and controlled loading props", () => {
    const action = vi.fn();
    const { rerender } = render(
      <ActionButton onClick={action} disabled>
        Join
      </ActionButton>
    );

    const button = screen.getByRole("button", { name: "Join" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(action).not.toHaveBeenCalled();

    rerender(
      <ActionButton onClick={action} loading workingLabel="Loading...">
        Join
      </ActionButton>
    );
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveTextContent("Loading...");
  });

  it("returns null for an unknown predefined action key and exports all 11 ACTIONS", () => {
    const { container } = render(<ActionButton action="unknown-action" />);
    expect(container).toBeEmptyDOMElement();
    expect(Object.keys(ACTIONS)).toEqual([
      "join",
      "join-waitlist",
      "request",
      "leave",
      "cancel-request",
      "leave-waitlist",
      "check-in",
      "approve",
      "reject",
      "edit",
      "cancel-event",
    ]);
  });

  it("picks exactly one action for each student situation in nextStudentAction()", () => {
    expect(nextStudentAction({ status: null })).toBe("join");
    expect(nextStudentAction({ status: null, registrationMode: "Approval" })).toBe("request");
    expect(nextStudentAction({ status: null, seatsRemaining: 0 })).toBe("join-waitlist");
    expect(nextStudentAction({ status: null, registrationMode: "Approval", seatsRemaining: 0 })).toBe("join-waitlist");
    expect(nextStudentAction({ status: "Confirmed" })).toBe("leave");
    expect(nextStudentAction({ status: "Pending" })).toBe("cancel-request");
    expect(nextStudentAction({ status: "Waitlisted" })).toBe("leave-waitlist");
    expect(nextStudentAction({ status: "Cancelled" })).toBe("join");
    expect(nextStudentAction({ status: "Rejected" })).toBeNull();
    expect(nextStudentAction({ status: "Confirmed", checkedIn: true })).toBeNull();
  });

  it("forwards accessible attributes such as aria-label", () => {
    render(<ActionButton aria-label="Approve Tech Talk">Approve</ActionButton>);
    expect(screen.getByRole("button", { name: "Approve Tech Talk" })).toBeInTheDocument();
  });
});
