import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/features/auth/components/login-form";

vi.mock("@/features/auth/actions", () => ({
  signInWithPasswordAction: vi.fn(async () => ({ status: "idle" })),
  resendConfirmationAction: vi.fn(async () => ({ status: "idle" })),
}));

describe("LoginForm accessibility & autofill", () => {
  it("wires accessible labels, autofill tokens, and show-password toggle", async () => {
    const user = userEvent.setup();
    render(<LoginForm next="/dashboard" />);

    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("type", "email");
    expect(email).toHaveAttribute("autocomplete", "username");
    expect(email).toBeRequired();

    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveAttribute("autocomplete", "current-password");
    expect(password).toBeRequired();

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);
    expect(password).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAccessibleName("Hide password");
  });

  it("announces callback auth errors via role=alert with resend confirmation button", () => {
    render(<LoginForm callbackError="link_expired" />);
    expect(screen.getByRole("alert")).toHaveTextContent(/expired/i);
    expect(
      screen.getByRole("button", { name: /resend confirmation email/i }),
    ).toBeInTheDocument();
  });

  it("explains cross-browser PKCE errors clearly", () => {
    render(<LoginForm callbackError="pkce_missing" />);
    expect(screen.getByRole("alert")).toHaveTextContent(/different browser/i);
  });
});
