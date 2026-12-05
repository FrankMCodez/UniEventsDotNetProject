import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MfaSetup from "./MfaSetup";
import * as auth from "../services/AuthService";

vi.mock("../services/AuthService");

describe("MfaSetup", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the key, then the recovery codes after a correct code", async () => {
    auth.getMfaStatus.mockResolvedValue({ enabled: false, canDisable: true });
    auth.setupMfa.mockResolvedValue({ otpAuthUri: "otpauth://totp/x", secret: "ABCD2345" });
    auth.enableMfa.mockResolvedValue({ recoveryCodes: ["AAAAA-BBBBB"] });

    render(<MfaSetup onDone={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Set up authenticator app" }));
    expect(await screen.findByText("ABCD 2345")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("6-digit code from your authenticator app"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Turn on two-step verification" }));

    expect(await screen.findByText("AAAAA-BBBBB")).toBeInTheDocument();
    expect(auth.enableMfa).toHaveBeenCalledWith("123456");
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("does not offer turn-off to accounts that must keep MFA", async () => {
    auth.getMfaStatus.mockResolvedValue({ enabled: true, canDisable: false });
    render(<MfaSetup onDone={vi.fn()} />);
    expect(await screen.findByText(/cannot be turned off/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Turn off/ })).not.toBeInTheDocument();
  });
});