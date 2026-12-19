import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp, residentUser, signedInAs } from "../../test/render-app";

describe("dashboard chat dock", () => {
  beforeEach(() => fakeBackend({ ...signedInAs(residentUser), "POST /api/chat/messages": { status: 404, body: { message: "Not found" } } }));

  it("opens as a side panel, expands, and closes back to the tab", async () => {
    const { user } = renderApp("/dashboard");
    await user.click(await screen.findByRole("button", { name: "Open Sync Assistant chat" }));

    const chat = screen.getByRole("dialog", { name: "Sync Assistant chat" });
    expect(chat).toHaveClass("lg:w-[30vw]");
    expect(screen.getByLabelText("Message")).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Expand chat" }));
    expect(chat).toHaveClass("w-full");
    expect(chat).not.toHaveClass("lg:w-[30vw]");

    await user.click(screen.getByRole("button", { name: "Close chat" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Sync Assistant chat" })).toBeInTheDocument();
  });

  it("answers with the labelled offline helper while the chat service is missing", async () => {
    const { user } = renderApp("/dashboard");
    await user.click(await screen.findByRole("button", { name: "Open Sync Assistant chat" }));
    await user.type(screen.getByLabelText("Message"), "How do I report debris?{Enter}");

    expect(await screen.findByText(/open Report, add a photo/)).toBeInTheDocument();
    expect(screen.getByText(/Offline helper/)).toBeInTheDocument();
  });

  it("shows the chatbot service's reply when it answers", async () => {
    fakeBackend({
      ...signedInAs(residentUser),
      "POST /api/chat/messages": { status: 200, body: { conversationId: "c1", reply: "Your report INC-1 is assigned.", modelVersion: "qwen3" } },
    });
    const { user } = renderApp("/dashboard");
    await user.click(await screen.findByRole("button", { name: "Open Sync Assistant chat" }));
    await user.type(screen.getByLabelText("Message"), "Status of my report{Enter}");

    expect(await screen.findByText("Your report INC-1 is assigned.")).toBeInTheDocument();
    expect(screen.queryByText(/Offline helper/)).not.toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    const { user } = renderApp("/dashboard");
    await user.click(await screen.findByRole("button", { name: "Open Sync Assistant chat" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("landing page chat dock", () => {
  beforeEach(() => fakeBackend({}));

  it("offers the Ask Sync tab on the landing page", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Open Sync Assistant chat" }));
    expect(screen.getByRole("dialog", { name: "Sync Assistant chat" })).toBeInTheDocument();
  });
});
