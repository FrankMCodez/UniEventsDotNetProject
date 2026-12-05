import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Dialog from "./Dialog";
import useConfirm from "./useConfirm";

describe("Dialog (Frank - G1/G7, replaces browser pop-ups)", () => {
  it("renders nothing when closed", () => {
    render(<Dialog open={false} title="Hidden" />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is a named modal dialog, focuses inside it and closes with Escape", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Cancel event?" onClose={onClose} actions={<button>Go back</button>}>
        <p>Students will be told.</p>
      </Dialog>
    );
    const dialog = screen.getByRole("dialog", { name: "Cancel event?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Go back" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("useConfirm resolves true when the user confirms", async () => {
    let answer;
    function Demo() {
      const [dialog, confirm] = useConfirm();
      return (
        <>
          <button onClick={async () => (answer = await confirm({ title: "Leave event?", confirmLabel: "Leave" }))}>
            Open
          </button>
          {dialog}
        </>
      );
    }
    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.click(await screen.findByRole("button", { name: "Leave" }));
    await vi.waitFor(() => expect(answer).toBe(true));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
