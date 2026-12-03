import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StatusBadge from "./StatusBadge";

describe("StatusBadge", () => {
  it.each([
    ["Approved", "status-badge--approved"],
    ["Confirmed", "status-badge--confirmed"],
    ["Pending", "status-badge--pending"],
    ["Waitlisted", "status-badge--waitlisted"],
    ["Rejected", "status-badge--rejected"],
    ["Cancelled", "status-badge--cancelled"],
  ])("renders %s with visible text, icon, and matching class", (status, expectedClass) => {
    const { container } = render(<StatusBadge status={status} />);
    const badge = screen.getByLabelText(`Status: ${status}`);

    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent(status);
    expect(badge).toHaveClass("status-badge", expectedClass);

    const icon = container.querySelector("svg.status-badge__icon");
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("normalizes status casing", () => {
    render(<StatusBadge status="  confirmed  " />);
    const badge = screen.getByLabelText("Status: Confirmed");
    expect(badge).toHaveTextContent("Confirmed");
    expect(badge).toHaveClass("status-badge--confirmed");
  });

  it("handles unknown status values gracefully", () => {
    render(<StatusBadge status="Archived" />);
    const badge = screen.getByLabelText("Status: Archived");
    expect(badge).toHaveTextContent("Archived");
    expect(badge).toHaveClass("status-badge", "status-badge--unknown");
  });

  it.each([null, undefined, "", "   "])("handles missing status (%p) gracefully", (missing) => {
    render(<StatusBadge status={missing} />);
    const badge = screen.getByLabelText("Status: Unknown");
    expect(badge).toHaveTextContent("Unknown");
    expect(badge).toHaveClass("status-badge", "status-badge--unknown");
  });

  it("supports custom className alongside theme classes", () => {
    render(<StatusBadge status="Pending" className="extra-class" />);
    expect(screen.getByLabelText("Status: Pending")).toHaveClass(
      "status-badge",
      "status-badge--pending",
      "extra-class"
    );
  });
});
