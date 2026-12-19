import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ScrollCue } from "./ScrollCue";

const setScrollY = (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true, writable: true });
  fireEvent.scroll(window);
};

describe("ScrollCue", () => {
  afterEach(() => setScrollY(0));

  it("shows at the top of the page and fades out once scrolled", () => {
    const { container } = render(<ScrollCue />);
    const cue = container.firstElementChild!;
    expect(cue).toHaveClass("opacity-100");

    setScrollY(400);
    expect(cue).toHaveClass("opacity-0");

    setScrollY(0);
    expect(cue).toHaveClass("opacity-100");
  });
});
