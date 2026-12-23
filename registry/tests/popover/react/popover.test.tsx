import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Popover, PopoverTrigger } from "../../../components/popover/react/popover";
import { flush, hydrate } from "../../helpers";
import { POPOVER_OPEN, installPlatformShims } from "../../platform-shims";

import type { ReactElement } from "react";

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

function Delivery(): ReactElement {
  return (
    <>
      <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
      <Popover id="delivery">Delivered on Tuesday.</Popover>
    </>
  );
}

function GiftNote({ onOpenChange }: { onOpenChange?: (open: boolean) => void }): ReactElement {
  return (
    <>
      <PopoverTrigger controls="gift">Add a gift</PopoverTrigger>
      <Popover id="gift" role="dialog" aria-label="Add a gift" onOpenChange={onOpenChange}>
        <input aria-label="What" />
      </Popover>
    </>
  );
}

function ControlledNote(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PopoverTrigger controls="gift">Add a gift</PopoverTrigger>
      <Popover id="gift" role="dialog" aria-label="Add a gift" open={open} onOpenChange={setOpen}>
        <button type="button" onClick={() => setOpen(false)}>
          Save
        </button>
      </Popover>
      <output>{open ? "open" : "closed"}</output>
    </>
  );
}

describe("Popover", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("renders the panel as an auto popover", async () => {
    render(<Delivery />);
    await flush();

    expect(document.getElementById("delivery")).toHaveAttribute("popover", "auto");
  });

  it("points the trigger at the panel with a toggle-popover command", async () => {
    render(<Delivery />);
    await flush();

    expect(screen.getByRole("button", { name: "Delivery" })).toHaveAttribute("commandfor", "delivery");
  });

  it("opens the panel when the trigger is pressed", async () => {
    render(<Delivery />);

    await userEvent.click(screen.getByRole("button", { name: "Delivery" }));

    expect(document.getElementById("delivery")).toHaveAttribute(POPOVER_OPEN);
  });

  it("renders a dialog panel as a <dialog>", async () => {
    render(<GiftNote />);
    await flush();

    expect(document.getElementById("gift")?.localName).toBe("dialog");
  });

  it("names a dialog panel with aria-label", async () => {
    render(<GiftNote />);
    await flush();

    expect(document.getElementById("gift")).toHaveAttribute("aria-label", "Add a gift");
  });

  it("gives a dialog a close button", async () => {
    render(<GiftNote />);
    await flush();

    expect(screen.getByRole("button", { name: "Close", hidden: true })).toHaveAttribute("command", "hide-popover");
  });

  it("names the close button with closeLabel", async () => {
    render(
      <Popover id="gift" role="dialog" aria-label="Cadeau" closeLabel="Sluiten">
        <input aria-label="Wat" />
      </Popover>,
    );
    await flush();

    expect(screen.getByRole("button", { name: "Sluiten", hidden: true })).toBeInTheDocument();
  });

  it("renders role=\"group\" on a group panel", async () => {
    render(
      <Popover id="amount" role="group" aria-label="Amount">
        <button type="button">More</button>
      </Popover>,
    );
    await flush();

    expect(document.getElementById("amount")).toHaveAttribute("role", "group");
  });

  it("passes placement to the host", async () => {
    const { container } = render(<Popover placement="top-end">Text</Popover>);
    await flush();

    expect(container.querySelector("artui-popover")).toHaveAttribute("placement", "top-end");
  });

  it("passes offset to the host", async () => {
    const { container } = render(<Popover offset={8}>Text</Popover>);
    await flush();

    expect(container.querySelector("artui-popover")).toHaveAttribute("offset", "8");
  });

  it("calls onOpenChange with true when the user opens it", async () => {
    const handleOpenChange = vi.fn();
    render(<GiftNote onOpenChange={handleOpenChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Add a gift" }));

    expect(handleOpenChange).toHaveBeenCalledWith(true);
  });

  it("calls onOpenChange with false when Escape closes it", async () => {
    const handleOpenChange = vi.fn();
    render(<GiftNote onOpenChange={handleOpenChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Add a gift" }));

    await userEvent.keyboard("{Escape}");

    expect(handleOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("closes a controlled popover when open turns false", async () => {
    render(<ControlledNote />);
    await userEvent.click(screen.getByRole("button", { name: "Add a gift" }));

    await userEvent.click(screen.getByRole("button", { name: "Save", hidden: true }));
    await flush();

    expect(document.getElementById("gift")).not.toHaveAttribute(POPOVER_OPEN);
  });

  it("keeps controlled state in step with light dismiss", async () => {
    render(<ControlledNote />);
    await userEvent.click(screen.getByRole("button", { name: "Add a gift" }));

    await userEvent.keyboard("{Escape}");

    expect(screen.getByRole("status")).toHaveTextContent("closed");
  });

  it("reports a trigger whose controls matches no element", async () => {
    render(<PopoverTrigger controls="missing">Delivery</PopoverTrigger>);
    await flush();

    expect(screen.getByRole("button", { name: "Delivery" }).getAttribute("data-artui-error")).toContain('commandfor="missing"');
  });

  it("renders the trigger and panel into the server HTML", () => {
    const html = renderToString(<Delivery />);

    expect(parse(html).querySelector("artui-popover > div#delivery[popover]")).not.toBeNull();
  });

  it("hydrates server HTML without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<GiftNote />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("hydrates server HTML without a console error", async () => {
    await hydrate(<GiftNote />);

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
