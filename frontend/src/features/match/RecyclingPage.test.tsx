import { screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { renderApp } from "../../test/render-app";
import { centreFor, validateRequest } from "./recycling-requests";

beforeAll(() => {
  // jsdom has no object URLs.
  URL.createObjectURL ??= () => "blob:preview";
  URL.revokeObjectURL ??= () => {};
});

describe("recycling rules", () => {
  it("sends e-waste only to an e-waste centre", () => {
    expect(centreFor.eWaste.name).toMatch(/e-waste/i);
  });

  it("asks for what, how much, where and a date that isn't past", () => {
    const errors = validateRequest(
      { title: " ", quantity: "0", pickupArea: "", availableFrom: "2026-12-01" },
      "2026-12-19",
    );
    expect(Object.keys(errors).sort()).toEqual(["availableFrom", "pickupArea", "quantity", "title"]);
  });
});

describe("recycling page", () => {
  it("uploads an item with a photo and lists it with its suggested centre", async () => {
    const { user } = renderApp("/recycling");
    const form = await screen.findByRole("form", { name: "Upload an item" });

    await user.upload(within(form).getByLabelText(/Choose a photo of the item/), new File(["x"], "tiles.jpg", { type: "image/jpeg" }));
    expect(within(form).getByRole("img", { name: "Preview of the item to recycle" })).toBeInTheDocument();

    await user.type(within(form).getByLabelText("What is it?"), "Copper pipes");
    await user.selectOptions(within(form).getByLabelText("Material"), "metal");
    await user.type(within(form).getByLabelText("Amount"), "40");
    await user.selectOptions(within(form).getByLabelText("Unit"), "kg");
    await user.type(within(form).getByLabelText("Pickup area"), "Ameerpet");
    await user.click(within(form).getByRole("button", { name: "Submit for recycling" }));

    expect(within(form).getByRole("status")).toHaveTextContent("Balanagar metal recovery unit");
    const card = screen.getByRole("listitem", { name: "Copper pipes" });
    expect(card).toHaveTextContent("40 kg");
    expect(card).toHaveTextContent("Submitted");
    expect(within(card).getByRole("img", { name: "Photo of Copper pipes" })).toBeInTheDocument();
  });

  it("explains what's missing instead of submitting", async () => {
    const { user } = renderApp("/recycling");
    await user.click(await screen.findByRole("button", { name: "Submit for recycling" }));
    expect(screen.getByText(/Say what the item is/)).toBeInTheDocument();
    expect(screen.getByLabelText("Pickup area")).toHaveAttribute("aria-invalid", "true");
  });
});
