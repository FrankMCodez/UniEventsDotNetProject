import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ActionButton from "./ActionButton";

describe("ActionButton", () => {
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
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("action-btn", "secondary");
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit");

    rerender(<ActionButton variant="danger">Leave</ActionButton>);
    expect(screen.getByRole("button", { name: "Leave" })).toHaveClass("action-btn", "danger");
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

  it("prevents repeated clicks while the async action is still running", async () => {
    let resolveAction;
    const action = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveAction = resolve;
        })
    );

    render(
      <ActionButton onClick={action} workingLabel="Approving...">
        Approve
      </ActionButton>
    );

    const button = screen.getByRole("button", { name: "Approve" });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);

    expect(action).toHaveBeenCalledTimes(1);

    resolveAction();
    await waitFor(() => expect(button).not.toBeDisabled());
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

  it("forwards accessible attributes such as aria-label", () => {
    render(<ActionButton aria-label="Approve Tech Talk">Approve</ActionButton>);
    expect(screen.getByRole("button", { name: "Approve Tech Talk" })).toBeInTheDocument();
  });
});
