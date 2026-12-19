import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

type User = ReturnType<typeof renderApp>["user"];

async function fillDetails(user: User, email: string) {
  await user.type(screen.getByLabelText("Full name"), "Asha Rao");
  await user.type(screen.getByLabelText("Email address", { exact: false }), email);
  await user.type(screen.getByLabelText("Mobile number"), "9876543210");
  await user.type(screen.getByLabelText("Password"), "Dustfree2026");
  await user.type(screen.getByLabelText("Confirm password"), "Dustfree2026");
}

async function readDemoCode(): Promise<string> {
  const note = await screen.findByText(/Demo mode:/);
  const code = note.parentElement?.textContent?.match(/\d{6}/)?.[0];
  if (!code) throw new Error("No demo code on screen");
  return code;
}

describe("create account", () => {
  it("opens from the sign-in page", async () => {
    fakeBackend({});
    const { user } = renderApp("/login");
    await user.click(screen.getByRole("link", { name: "Sign up" }));
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });

  it("shows what is wrong before sending a code", async () => {
    fakeBackend({});
    const { user } = renderApp("/signup");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Send verification code" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a 10-digit Indian mobile number.")).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveFocus();
  });

  it("asks GHMC staff for a role and an employee ID", async () => {
    fakeBackend({});
    const { user } = renderApp("/signup");
    await user.click(screen.getByRole("radio", { name: /GHMC employee/ }));
    await user.click(screen.getByRole("radio", { name: /Field operator/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("GHMC employee ID")).toBeInTheDocument();
  });

  it("rejects a wrong code", async () => {
    fakeBackend({});
    const { user } = renderApp("/signup");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await fillDetails(user, "wrong-code@example.com");
    await user.click(screen.getByRole("button", { name: "Send verification code" }));
    const code = await readDemoCode();
    await user.type(screen.getByLabelText("Verification code"), code === "000000" ? "111111" : "000000");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't right");
  });

  it("verifies the email and creates a resident account", async () => {
    fakeBackend({});
    const { user } = renderApp("/signup");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await fillDetails(user, "asha@example.com");
    await user.click(screen.getByRole("button", { name: "Send verification code" }));

    const code = await readDemoCode();
    await user.type(screen.getByLabelText("Verification code"), code);
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect(await screen.findByRole("heading", { name: "Check and create" })).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    const create = screen.getByRole("button", { name: "Create account" });
    expect(create).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /I agree/ }));
    await user.click(create);

    expect(await screen.findByRole("heading", { name: "Welcome, Asha" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to sign in" })).toHaveAttribute("href", "/login");
  });
});
