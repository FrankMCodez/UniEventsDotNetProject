import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StatusBadge from "./StatusBadge";
import StatusLegend from "./StatusLegend";

describe("StatusBadge (Mihigo - C3 colour code)", () => {
  it.each([
    ["Confirmed", "Confirmed", "tone-ok", "status-badge--confirmed"],
    ["Pending", "Pending approval", "tone-warn", "status-badge--pending"],
    ["Waitlisted", "Waitlisted", "tone-info", "status-badge--waitlisted"],
    ["Cancelled", "Cancelled", "tone-neutral", "status-badge--cancelled"],
    ["Rejected", "Declined", "tone-danger", "status-badge--rejected"],
    ["Attended", "Attended", "tone-ok", "status-badge--attended"],
  ])("renders registration status %s with label %s, tone, and icon", (status, label, toneClass, modifierClass) => {
    const { container } = render(<StatusBadge status={status} />);
    const badge = screen.getByLabelText(`Status: ${label}`);

    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent(label);
    expect(badge).toHaveClass("status-badge", toneClass, modifierClass);
    expect(badge).toHaveAttribute("title");

    const icon = container.querySelector("svg.status-badge__icon");
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("distinguishes event meanings from registration meanings when kind='event'", () => {
    const { rerender } = render(<StatusBadge status="Pending" kind="event" />);
    const pendingEvent = screen.getByLabelText("Status: Awaiting approval");
    expect(pendingEvent).toHaveTextContent("Awaiting approval");
    expect(pendingEvent).toHaveClass("tone-warn");
    expect(pendingEvent).toHaveAttribute("title", expect.stringContaining("admin"));

    rerender(<StatusBadge status="Approved" kind="event" />);
    expect(screen.getByLabelText("Status: Approved")).toHaveClass("tone-ok", "status-badge--approved");

    rerender(<StatusBadge status="Rejected" kind="event" />);
    const rejectedEvent = screen.getByLabelText("Status: Rejected");
    expect(rejectedEvent).toHaveTextContent("Rejected");
    expect(rejectedEvent).toHaveClass("tone-danger");
  });

  it("normalizes status casing and whitespace", () => {
    render(<StatusBadge status="  confirmed  " />);
    const badge = screen.getByLabelText("Status: Confirmed");
    expect(badge).toHaveTextContent("Confirmed");
    expect(badge).toHaveClass("tone-ok", "status-badge--confirmed");
  });

  it("falls back to a neutral badge for unknown statuses", () => {
    render(<StatusBadge status="Something" />);
    const badge = screen.getByLabelText("Status: Something");
    expect(badge).toHaveTextContent("Something");
    expect(badge).toHaveClass("status-badge", "tone-neutral", "status-badge--unknown");
  });

  it.each([null, undefined, "", "   "])("handles missing status (%p) gracefully", (missing) => {
    render(<StatusBadge status={missing} />);
    const badge = screen.getByLabelText("Status: Unknown");
    expect(badge).toHaveTextContent("Unknown");
    expect(badge).toHaveClass("status-badge", "tone-neutral", "status-badge--unknown");
  });

  it("supports custom className", () => {
    render(<StatusBadge status="Waitlisted" className="extra-class" />);
    expect(screen.getByLabelText("Status: Waitlisted")).toHaveClass(
      "status-badge",
      "tone-info",
      "extra-class"
    );
  });

  it("StatusLegend lists every registration status and meaning", () => {
    render(<StatusLegend />);
    for (const label of ["Confirmed", "Pending approval", "Waitlisted", "Cancelled", "Declined", "Attended"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText("You have a seat.")).toBeInTheDocument();
    expect(screen.getByText("The event is full. You move up if a seat frees.")).toBeInTheDocument();
  });
});
