import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GuestEventAction from "./GuestEventAction";

const event = { id: 5, title: "Career Day", registrationMode: "Open", seatsRemaining: 10 };

describe("GuestEventAction (Mohammed - B2)", () => {
    it("asks a visitor to sign in and passes the event they wanted to join", () => {
        const onSignIn = vi.fn();
        render(<GuestEventAction event={event} onSignIn={onSignIn} />);
        fireEvent.click(screen.getByRole("button"));
        expect(onSignIn).toHaveBeenCalledWith(expect.stringContaining("Career Day"), event);
    });
});