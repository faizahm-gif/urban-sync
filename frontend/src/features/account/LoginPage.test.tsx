import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("sign in", () => {
  it("reaches the sign-in page from the header", async () => {
    fakeBackend({});
    const { user } = renderApp();
    await user.click(await screen.findByRole("link", { name: "Sign in" }));
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("shows an error when the password is wrong", async () => {
    fakeBackend({ "POST /api/auth/login": { status: 401, body: { message: "Invalid credentials" } } });
    const { user } = renderApp("/login");
    await user.type(screen.getByLabelText("Email address"), "resident@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
  });

  it("shows and hides the password", async () => {
    fakeBackend({});
    const { user } = renderApp("/login");
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("signs in, opens the dashboard and offers sign out", async () => {
    fakeBackend({
      "POST /api/auth/login": { status: 200, body: { userId: "u1", email: "resident@example.com", role: "resident" } },
    });
    const { user } = renderApp("/login");
    await user.type(screen.getByLabelText("Email address"), "resident@example.com");
    await user.type(screen.getByLabelText("Password"), "correct");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Dust and recovery at a glance" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
});
