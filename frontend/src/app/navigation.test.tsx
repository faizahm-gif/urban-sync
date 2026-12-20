import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../test/render-app";
import { allNavLinks } from "./navigation";

describe("site navigation", () => {
  beforeEach(() => fakeBackend({}));

  it("opens a page from the nav bar", async () => {
    const { user } = renderApp();
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "3D visuals" }));
    expect(await screen.findByRole("heading", { level: 1, name: "3D visualisation" })).toBeInTheDocument();
  });

  it("keeps About and Contact out of the nav bar and in the footer", () => {
    renderApp();
    const mainNav = screen.getByRole("navigation", { name: "Main" });
    expect(within(mainNav).queryByRole("button", { name: /About/ })).not.toBeInTheDocument();
    expect(within(mainNav).queryByRole("link", { name: "About us" })).not.toBeInTheDocument();
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "About us" })).toHaveAttribute("href", "/about");
    expect(within(footer).getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("shows Vision Model, 3D visuals, Recycling and Recovery as links in the nav bar, with Dashboard last", () => {
    renderApp();
    const mainNav = screen.getByRole("navigation", { name: "Main" });
    expect(within(mainNav).queryByRole("button")).not.toBeInTheDocument();
    expect(within(mainNav).getByRole("link", { name: "Vision Model" })).toHaveAttribute("href", "/vision-model");
    expect(within(mainNav).getByRole("link", { name: "3D visuals" })).toHaveAttribute("href", "/twin");
    expect(within(mainNav).getByRole("link", { name: "Recycling" })).toHaveAttribute("href", "/recycling");
    expect(within(mainNav).getByRole("link", { name: "Recovery" })).toHaveAttribute("href", "/recovery");
    const labels = within(mainNav).getAllByRole("link").map((link) => link.textContent);
    expect(labels.at(-1)).toBe("Dashboard");
    expect(within(mainNav).getByRole("link", { name: "Dashboard" })).toHaveClass("border");
    expect(within(mainNav).getByRole("link", { name: "Recovery" })).not.toHaveClass("border");
  });

  it("lists every destination in the mobile menu", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const mobileNav = document.getElementById("mobile-nav")!;
    for (const link of allNavLinks) {
      expect(within(mobileNav).getByRole("link", { name: link.label })).toHaveAttribute("href", link.path);
    }
  });

  it("keeps Report out of the header and offers it on the home page", () => {
    renderApp();
    expect(screen.queryByRole("link", { name: "Report" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Report waste" })).toHaveAttribute("href", "/report");
    expect(screen.queryByRole("link", { name: "Explore map" })).not.toBeInTheDocument();
  });

  it("shows a map preview above the address card that opens the interactive map", () => {
    renderApp();
    expect(screen.getByRole("link", { name: "Open the interactive map" })).toHaveAttribute("href", "/map");
  });

  it("opens the Sync+ page from the header", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("link", { name: "Try Sync+" }));
    expect(screen.getByRole("heading", { level: 1, name: "Sync+" })).toBeInTheDocument();
  });

  it("shows a not-found page for an unknown URL", () => {
    renderApp("/nowhere");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
