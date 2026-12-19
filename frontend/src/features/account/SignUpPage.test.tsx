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

const signUpRoutes = {
  "POST /api/auth/signup/code": { status: 201, body: { expiresAt: "2026-12-20T10:10:00Z", demoCode: "482913" } },
  "POST /api/auth/signup/verify": { status: 204 },
  "POST /api/auth/signup": { status: 201, body: { email: "asha@example.com", role: "resident", status: "active" } },
};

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
    await user.click(screen.getByRole("button", { name: "Send verification code" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a 10-digit Indian mobile number.")).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveFocus();
  });

  it("rejects a wrong code", async () => {
    fakeBackend({
      ...signUpRoutes,
      "POST /api/auth/signup/verify": { status: 400, body: { message: "That code isn't right. Check it and try again." } },
    });
    const { user } = renderApp("/signup");
    await fillDetails(user, "wrong-code@example.com");
    await user.click(screen.getByRole("button", { name: "Send verification code" }));
    const code = await readDemoCode();
    await user.type(screen.getByLabelText("Verification code"), code === "000000" ? "111111" : "000000");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't right");
  });

  it("verifies the email and creates a resident account", async () => {
    const fetchMock = fakeBackend(signUpRoutes);
    const { user } = renderApp("/signup");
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

    const createCall = fetchMock.mock.calls.find(([url, init]) => url === "/api/auth/signup" && init?.method === "POST");
    const sent = JSON.parse(String(createCall?.[1]?.body));
    expect(sent).toMatchObject({ accountType: "civilian", role: "resident", phone: "9876543210", email: "asha@example.com" });
    expect(sent).not.toHaveProperty("confirmPassword");

    // The code step sends the same body, because Supabase creates the unconfirmed account there.
    const codeCall = fetchMock.mock.calls.find(([url]) => url === "/api/auth/signup/code");
    expect(JSON.parse(String(codeCall?.[1]?.body))).toEqual(sent);
  });
});
