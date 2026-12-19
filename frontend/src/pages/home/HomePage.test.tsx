import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("home page feature sections", () => {
  beforeEach(() => fakeBackend({}));

  it("links the Vision model and 3D visualisation sections to their pages", () => {
    renderApp();
    const vision = document.getElementById("vision-model")!;
    const twin = document.getElementById("3d-visualisation")!;
    expect(within(vision).getByRole("link", { name: "Open the Vision model" })).toHaveAttribute("href", "/vision-model");
    expect(within(twin).getByRole("link", { name: "Open the 3D visualisation" })).toHaveAttribute("href", "/twin");
    expect(screen.getByRole("heading", { level: 2, name: "3D visualisation" })).toBeInTheDocument();
  });
});
