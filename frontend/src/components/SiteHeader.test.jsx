import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SiteHeader from "./SiteHeader";

describe("SiteHeader (Frank - G1 accessibility)", () => {
  it("starts with a 'Skip to main content' link and marks the current page", () => {
    render(<SiteHeader user={null} items={[["home", "Home"]]} current="home" onNavigate={() => {}} onSignIn={() => {}} />);
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
  });
});
