import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../test/render-app";
import { allNavLinks } from "./navigation";

describe("site navigation", () => {
  beforeEach(() => fakeBackend({}));

  it("opens a section page from a navigation menu", async () => {
    const { user } = renderApp();
    await user.click(screen.getAllByRole("button", { name: /Waste & recovery/ })[0]);
    await user.click(await screen.findByRole("menuitem", { name: "3D visualisation" }));
    expect(screen.getByRole("heading", { level: 1, name: "3D visualisation" })).toBeInTheDocument();
  });

  it("lists every destination in the mobile menu", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const mobileNav = document.getElementById("mobile-nav")!;
    for (const link of allNavLinks) {
      expect(within(mobileNav).getByRole("link", { name: link.label })).toHaveAttribute("href", link.path);
    }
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
