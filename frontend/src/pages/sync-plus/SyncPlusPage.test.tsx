import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

describe("Sync+ pricing page", () => {
  beforeEach(() => fakeBackend({}));

  it("switches the Team price between monthly and annual billing", async () => {
    const { user } = renderApp("/sync-plus");
    const billingSwitch = screen.getByRole("switch", { name: "Bill annually" });
    expect(billingSwitch).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("₹4,999")).toBeInTheDocument();

    await user.click(billingSwitch);

    expect(billingSwitch).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("₹3,999")).toBeInTheDocument();
    expect(screen.getByText("billed annually")).toBeInTheDocument();
  });

  it("sends each plan's call to action somewhere real", () => {
    renderApp("/sync-plus");
    expect(screen.getByRole("link", { name: "Report an issue" })).toHaveAttribute("href", "/report");
    expect(screen.getByRole("link", { name: "Talk to us about Team" })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "Contact the team" })).toHaveAttribute("href", "/contact");
  });
});
