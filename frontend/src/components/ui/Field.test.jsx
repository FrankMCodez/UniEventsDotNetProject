import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Field from "./Field";

describe("Field (Frank - G1 accessibility)", () => {
  it("links the label to the input", () => {
    render(<Field label="Event title"><input /></Field>);
    expect(screen.getByLabelText("Event title")).toBeInTheDocument();
  });

  it("links the hint and the error to the input and marks it invalid", () => {
    render(
      <Field label="Capacity" hint="How many seats" error="Capacity must be at least 1" required>
        <input type="number" />
      </Field>
    );
    const input = screen.getByLabelText(/Capacity/);
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("How many seats Capacity must be at least 1");
    expect(screen.getByRole("alert")).toHaveTextContent("Capacity must be at least 1");
  });
});
