import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AccountMenu from "./AccountMenu";

const user = { id: 3, fullName: "Aline Uwase", email: "aline@unievents.test", role: "Student" };

describe("AccountMenu (Frank)", () => {
  it("shows the avatar, opens and closes, and signs out", () => {
    const onLogout = vi.fn();
    const onNavigate = vi.fn();
    render(<AccountMenu user={user} onNavigate={onNavigate} onLogout={onLogout} />);
    const button = screen.getByRole("button", { name: "Account menu for Aline Uwase" });
    expect(button).toHaveTextContent("AU");
    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("aline@unievents.test")).toBeVisible();
    expect(screen.getByRole("switch")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("button", { name: "Security & MFA" }));
    expect(onNavigate).toHaveBeenCalledWith("security");

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("button", { name: /Sign out/ }));
    expect(onLogout).toHaveBeenCalled();
  });
});
