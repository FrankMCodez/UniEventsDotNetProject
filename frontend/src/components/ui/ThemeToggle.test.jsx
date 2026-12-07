import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ThemeToggle from "./ThemeToggle";

describe("ThemeToggle (Frank - G2 dark and light mode)", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "dark";
  });

  it("is a switch that changes the theme at once and remembers the choice", () => {
    render(<ThemeToggle />);
    const toggle = screen.getByRole("switch", { name: "Switch to light mode" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("unievents-theme")).toBe("light");
    expect(screen.getByRole("switch", { name: "Switch to dark mode" })).toHaveAttribute("aria-checked", "false");
  });

  it("keeps two switches on the page in step", () => {
    render(<><ThemeToggle /><ThemeToggle label /></>);
    fireEvent.click(screen.getAllByRole("switch")[0]);
    screen.getAllByRole("switch").forEach((s) => expect(s).toHaveAttribute("aria-checked", "false"));
    expect(screen.getByText("Light mode")).toBeInTheDocument();
  });
});
