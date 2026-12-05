import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ActivityLogPage from "./ActivityLogPage";
import * as AdminService from "../../services/AdminService";

vi.mock("../../services/AdminService", () => ({ getActivity: vi.fn() }));

const page = (n) => ({
  items: [{ id: n, createdAt: "2026-12-04T08:00:00Z", action: "SignInFailed", userName: null, entityType: "User", entityId: null, details: "Wrong password" }],
  total: 45, page: n, pageSize: 20, totalPages: 3,
});

describe("ActivityLogPage (Uwera - E5)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AdminService.getActivity).mockImplementation(({ page: n }) => Promise.resolve(page(n)));
  });

  it("loads page 1, then the next page, then filters by action", async () => {
    render(<ActivityLogPage />);
    expect(await screen.findByText("Wrong password")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await vi.waitFor(() => expect(AdminService.getActivity).toHaveBeenLastCalledWith({ action: "", page: 2, pageSize: 20 }));

    fireEvent.change(screen.getByLabelText("Show"), { target: { value: "SignInFailed" } });
    await vi.waitFor(() =>
      expect(AdminService.getActivity).toHaveBeenLastCalledWith({ action: "SignInFailed", page: 1, pageSize: 20 }));
  });
});