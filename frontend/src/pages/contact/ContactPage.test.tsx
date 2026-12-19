import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("about and contact pages", () => {
  beforeEach(() => fakeBackend({}));

  it("opens the about page from the navigation", async () => {
    const { user } = renderApp();
    await user.click(screen.getAllByRole("button", { name: /About/ })[0]);
    await user.click(await screen.findByRole("menuitem", { name: "About us" }));
    expect(screen.getByRole("heading", { level: 1, name: /Cutting Hyderabad's dust/ })).toBeInTheDocument();
  });

  it("labels the contact details as synthetic", () => {
    renderApp("/contact");
    expect(screen.getByRole("note")).toHaveTextContent("synthetic");
    expect(screen.getByRole("link", { name: "hello@urbansync.example" })).toHaveAttribute("href", "mailto:hello@urbansync.example");
  });

  it("asks for a name, a valid email and a message before opening the email app", async () => {
    const { user } = renderApp("/contact");
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Open in my email app" }));
    expect(screen.getByText("Enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Write a message.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
