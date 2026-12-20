import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("password reset", () => {
  it("sends a code, changes the password with it, and returns to sign-in", async () => {
    const fetchMock = fakeBackend({
      "POST /api/auth/password/forgot": { status: 202, body: { expiresAt: "2026-12-20T10:10:00Z", demoCode: "482913" } },
      "POST /api/auth/password/reset": { status: 204 },
    });
    const { user } = renderApp("/reset-password");
    await user.type(screen.getByLabelText("Email address"), "asha@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset code" }));

    expect(await screen.findByRole("heading", { name: "Choose a new password" })).toBeInTheDocument();
    expect(screen.getByText("482913")).toBeInTheDocument();
    const change = screen.getByRole("button", { name: "Change password" });
    await user.type(screen.getByLabelText("Reset code"), "482913");
    await user.type(screen.getByLabelText("New password"), "short");
    expect(change).toBeDisabled();
    await user.clear(screen.getByLabelText("New password"));
    await user.type(screen.getByLabelText("New password"), "Cleanair2027");
    await user.click(change);

    expect(await screen.findByText("Password changed. Sign in with your new password.")).toBeInTheDocument();
    const resetCall = fetchMock.mock.calls.find(([url]) => url === "/api/auth/password/reset");
    expect(JSON.parse(String(resetCall?.[1]?.body))).toEqual({ email: "asha@example.com", code: "482913", password: "Cleanair2027" });
  });

  it("shows the server's message for a wrong code", async () => {
    fakeBackend({
      "POST /api/auth/password/forgot": { status: 202, body: { expiresAt: "2026-12-20T10:10:00Z" } },
      "POST /api/auth/password/reset": { status: 400, body: { message: "That code isn't right or has expired. Check it, or send a new one." } },
    });
    const { user } = renderApp("/reset-password");
    await user.type(screen.getByLabelText("Email address"), "asha@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset code" }));
    await user.type(await screen.findByLabelText("Reset code"), "000000");
    await user.type(screen.getByLabelText("New password"), "Cleanair2027");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't right");
  });
});
