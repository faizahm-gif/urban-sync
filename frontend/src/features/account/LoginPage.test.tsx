import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { safeNextPath } from "./RequireSignIn";
import { fakeBackend, renderApp } from "../../test/render-app";

async function signIn(user: ReturnType<typeof renderApp>["user"], username: string, password: string) {
  await user.type(screen.getByLabelText("Username"), username);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("sign in", () => {
  it("reaches the sign-in page from the header", async () => {
    fakeBackend({});
    const { user } = renderApp();
    await user.click(await screen.findByRole("link", { name: "Sign in" }));
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("shows an error when the username or password is wrong", async () => {
    fakeBackend({});
    const { user } = renderApp("/login");
    await signIn(user, "admin", "wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent("Username or password is incorrect.");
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

  it("signs in as admin, opens the dashboard and offers sign out", async () => {
    fakeBackend({});
    const { user } = renderApp("/login");
    await signIn(user, "admin", "admin");
    expect(await screen.findByRole("heading", { level: 1, name: "Dust and recovery at a glance" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("returns to the page that asked for sign-in", async () => {
    fakeBackend({});
    const { user } = renderApp("/login?next=%2Fsync-plus");
    await signIn(user, "admin", "admin");
    expect(await screen.findByRole("heading", { level: 1, name: /Sync\+/ })).toBeInTheDocument();
  });

  it("never sends the user to another site after sign-in", () => {
    expect(safeNextPath("/report")).toBe("/report");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });

  it("links to password reset", async () => {
    fakeBackend({});
    renderApp("/login");
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/reset-password");
  });
});
