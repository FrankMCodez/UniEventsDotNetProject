import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Notice from "./Notice";

describe("Notice", () => {
  it("shows nothing when there is no message", () => {
    const { container } = render(<Notice message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows an error message with the error style", () => {
    render(<Notice message={{ type: "error", text: "Event is full" }} />);
    const box = screen.getByText("Event is full");
    expect(box).toHaveClass("notice", "error");
  });

  it("is announced to screen readers: errors as alert, success as status (G1)", () => {
    const { rerender } = render(<Notice message={{ type: "error", text: "Wrong code" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Wrong code");
    rerender(<Notice message={{ type: "ok", text: "Saved" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });
});
