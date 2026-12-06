import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import BecomeOrganizer from "./BecomeOrganizer";
import * as AccountService from "../services/AccountService";

vi.mock("../services/AccountService", () => ({ getMe: vi.fn(), requestOrganizer: vi.fn() }));

const me = (status) => ({
    id: 1, fullName: "Aline", email: "a@auca.ac.rw", role: "Student", twoFactorEnabled: false,
    organizerRequestStatus: status, organizerRequestReason: null, organizerRequestedAt: "2026-12-05T08:00:00Z"
});

describe("BecomeOrganizer (Mohammed - B3)", () => {
    beforeEach(() => vi.clearAllMocks());

    it("sends the request and then shows that it is waiting", async () => {
        vi.mocked(AccountService.getMe).mockResolvedValue(me("None"));
        vi.mocked(AccountService.requestOrganizer).mockResolvedValue(me("Pending"));
        render(<BecomeOrganizer />);
        fireEvent.change(await screen.findByLabelText(/Which club or department/), { target: { value: "AUCA Computer Club events" } });
        fireEvent.click(screen.getByRole("button", { name: "Send request" }));
        expect(await screen.findByText(/is waiting for an admin/)).toBeInTheDocument();
        expect(AccountService.requestOrganizer).toHaveBeenCalledWith("AUCA Computer Club events");
    });

    it("does not offer the form while a request is waiting", async () => {
        vi.mocked(AccountService.getMe).mockResolvedValue(me("Pending"));
        render(<BecomeOrganizer />);
        expect(await screen.findByText(/is waiting for an admin/)).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Send request" })).toBeNull();
    });
});