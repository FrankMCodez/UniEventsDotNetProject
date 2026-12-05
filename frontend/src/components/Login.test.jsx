import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Login from "./Login";
import * as auth from "../services/AuthService";

vi.mock("../services/AuthService");

async function reachCodeStep() {
  auth.login.mockResolvedValue({ mfaRequired: true, mfaToken: "abc", token: null, user: null });
  const onLogin = vi.fn();
  render(<Login onLogin={onLogin} />);
  fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "a@b.com" } });
  fireEvent.change(screen.getByPlaceholderText(/Password/), { target: { value: "password1" } });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
  const field = await screen.findByLabelText("6-digit code from your authenticator app");
  return { field, onLogin };
}

describe("Login with MFA", () => {
  it("shows a labelled code field when the API answers mfaRequired", async () => {
    const { field } = await reachCodeStep();
    expect(field).toBeInTheDocument();
    expect(screen.getByText("Use a recovery code instead")).toBeInTheDocument();
  });

  it("finishes sign-in with the code and the mfaToken", async () => {
    const session = { token: "real", user: { id: 1 } };
    auth.loginMfa.mockResolvedValue(session);
    const { field, onLogin } = await reachCodeStep();
    fireEvent.change(field, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify" }));
    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(session));
    expect(auth.loginMfa).toHaveBeenCalledWith("abc", "123456");
  });
});