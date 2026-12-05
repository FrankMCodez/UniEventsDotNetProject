import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import usePrompt from "./usePrompt";

function Demo({ onAnswer }) {
  const [dialog, prompt] = usePrompt();
  return (
    <>
      <button onClick={async () => onAnswer(await prompt({ title: "Reject event", label: "Reason", confirmLabel: "Reject" }))}>
        Open
      </button>
      {dialog}
    </>
  );
}

describe("usePrompt (Frank - replaces window.prompt)", () => {
  it("returns the typed text when the user confirms", async () => {
    const onAnswer = vi.fn();
    render(<Demo onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const input = await screen.findByLabelText(/Reason/);
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "Venue is not available" } });
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await vi.waitFor(() => expect(onAnswer).toHaveBeenCalledWith("Venue is not available"));
  });

  it("returns null when the user goes back", async () => {
    const onAnswer = vi.fn();
    render(<Demo onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.click(await screen.findByRole("button", { name: "Go back" }));
    await vi.waitFor(() => expect(onAnswer).toHaveBeenCalledWith(null));
  });
});
