import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("home address card", () => {
  beforeEach(() => fakeBackend({}));

  it("asks for an address when it is empty", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("button", { name: "Get started" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter an address to get started.");
  });

  it("opens the interactive map for the entered address", async () => {
    const { user } = renderApp();
    await user.type(screen.getByLabelText("Address"), "Jeedimetla, Hyderabad");
    await user.click(screen.getByRole("button", { name: "Get started" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Interactive map of Hyderabad" })).toBeInTheDocument();
    expect(screen.getByLabelText("Ask the map")).toHaveValue("Jeedimetla, Hyderabad");
  });
});
