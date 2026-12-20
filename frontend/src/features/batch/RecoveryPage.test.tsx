import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp } from "../../test/render-app";
import { addToCart, cartTotal, listings } from "./recovered-materials";

describe("recovery cart rules", () => {
  it("never puts more in the cart than is available", () => {
    const doors = listings.find((listing) => listing.id === "wd-840")!;
    const cart = addToCart(addToCart([], doors, 20), doors, 20);
    expect(cart).toEqual([{ listingId: "wd-840", quantity: doors.available }]);
    expect(cartTotal(cart)).toBe(doors.available * doors.pricePerUnit);
  });
});

describe("recovery page", () => {
  it("lists recovered material and adds it to the cart with a total", async () => {
    const { user } = renderApp("/recovery");
    expect(await screen.findByRole("heading", { name: "Recovered materials" })).toBeInTheDocument();
    expect(screen.getByText(/Demo listings/)).toBeInTheDocument();

    const bricks = screen.getByRole("listitem", { name: "Reclaimed red clay bricks" });
    await user.click(within(bricks).getByRole("button", { name: "More Reclaimed red clay bricks" }));
    await user.click(within(bricks).getByRole("button", { name: "Add to cart" }));

    const cart = screen.getByRole("complementary", { name: "Your cart" });
    expect(within(cart).getByText("1,000 × ₹6 per brick")).toBeInTheDocument();
    expect(within(cart).getByText("Estimated total").nextSibling).toHaveTextContent("₹6,000");

    await user.click(within(cart).getByRole("button", { name: "Request purchase" }));
    expect(within(cart).getByRole("status")).toHaveTextContent("nothing was sent");
  });

  it("filters listings by material", async () => {
    const { user } = renderApp("/recovery");
    await user.click(await screen.findByRole("button", { name: "Metal" }));
    const list = screen.getByRole("list", { name: "Recovered material for sale" });
    expect(within(list).getAllByRole("listitem").map((item) => item.getAttribute("aria-labelledby"))).toEqual(["listing-mt-733"]);
  });
});
