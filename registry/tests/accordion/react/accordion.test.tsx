import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Accordion } from "../../../components/accordion/react/accordion";
import { flush, hydrate, renderServerHtml } from "../../helpers";
import { installPlatformShims } from "../../platform-shims";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TRIGGERS = "artui-accordion > :is(h2, h3, h4, h5, h6) > button";
const PANELS = "artui-accordion > [data-value]";

function getTriggers(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>(TRIGGERS));
}

function getTrigger(index: number): HTMLButtonElement {
  return getTriggers()[index] as HTMLButtonElement;
}

function getPanels(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(PANELS));
}

function getPanel(index: number): HTMLElement {
  return getPanels()[index] as HTMLElement;
}

function getOpenStates(root: ParentNode = document): boolean[] {
  return Array.from(root.querySelectorAll(PANELS), (panel) => !panel.hasAttribute("hidden"));
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}

// A real click: the button runs its --toggle command, the element answers it,
// and React flushes whatever the handlers changed.
async function userToggle(trigger: HTMLElement) {
  await act(async () => {
    trigger.click();
    await flush();
  });
}

async function pressKey(trigger: HTMLElement, key: string) {
  const user = userEvent.setup();
  trigger.focus();
  await user.keyboard(key);
  await settle();
}

async function settle() {
  await act(async () => {
    await flush();
  });
}

// What the browser does when find-in-page matches text in a closed panel.
async function revealByFindInPage(panel: HTMLElement) {
  await act(async () => {
    panel.dispatchEvent(new Event("beforematch", { bubbles: true }));
    panel.removeAttribute("hidden");
    await flush();
  });
}

function BasicAccordion({
  type,
  value,
  defaultValue,
  onValueChange,
  headingLevel = 3,
}: {
  type?: "single" | "multiple";
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: ((v: string) => void) | ((v: string[]) => void);
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}) {
  if (type === "multiple") {
    return (
      <Accordion
        type="multiple"
        value={value as string[] | undefined}
        defaultValue={defaultValue as string[] | undefined}
        onValueChange={onValueChange as ((v: string[]) => void) | undefined}
        headingLevel={headingLevel}
      >
        <Accordion.Item value="item-a">
          <Accordion.Header>
            <Accordion.Trigger>Section A</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel A content</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="item-b">
          <Accordion.Header>
            <Accordion.Trigger>Section B</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel B content</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    );
  }
  return (
    <Accordion
      type="single"
      value={value as string | undefined}
      defaultValue={defaultValue as string | undefined}
      onValueChange={onValueChange as ((v: string) => void) | undefined}
      headingLevel={headingLevel}
    >
      <Accordion.Item value="item-a">
        <Accordion.Header>
          <Accordion.Trigger>Section A</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel A content</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item-b">
        <Accordion.Header>
          <Accordion.Trigger>Section B</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel B content</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

function ThreeItemAccordion({
  middleDisabled = false,
}: {
  middleDisabled?: boolean;
}) {
  return (
    <Accordion headingLevel={3}>
      <Accordion.Item value="a">
        <Accordion.Header>
          <Accordion.Trigger>A</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel A</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="b" disabled={middleDisabled}>
        <Accordion.Header>
          <Accordion.Trigger>B</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel B</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="c">
        <Accordion.Header>
          <Accordion.Trigger>C</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel C</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

function StyledAccordion() {
  return (
    <Accordion headingLevel={3}>
      <Accordion.Item value="a" className="faq-item">
        <Accordion.Header className="faq-heading">
          <Accordion.Trigger className="faq-trigger">A</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel className="faq-panel">Panel A</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

describe("Accordion", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  // -------------------------------------------------------------------------
  // Markup
  // -------------------------------------------------------------------------

  it("renders each trigger as a button inside the heading", () => {
    render(<BasicAccordion />);

    expect(document.querySelectorAll('artui-accordion > h3 > button[type="button"]')).toHaveLength(2);
  });

  it("renders heading at the level specified by headingLevel", () => {
    render(<BasicAccordion headingLevel={4} />);

    expect(document.querySelectorAll("artui-accordion > h4 > button")).toHaveLength(2);
  });

  it("does not write headingLevel onto the accordion element", () => {
    render(<BasicAccordion headingLevel={4} />);

    expect(document.querySelector("artui-accordion")).not.toHaveAttribute("heading-level");
  });

  it("puts each panel right after its heading", () => {
    render(<BasicAccordion />);

    expect(getTrigger(1).parentElement?.nextElementSibling).toBe(getPanel(1));
  });

  it("points each trigger's commandfor at its own panel", () => {
    render(<BasicAccordion />);

    expect(document.getElementById(getTrigger(1).getAttribute("commandfor") ?? "")).toBe(getPanel(1));
  });

  it("gives each trigger the --toggle command", () => {
    render(<BasicAccordion />);

    expect(getTrigger(0)).toHaveAttribute("command", "--toggle");
  });

  it("puts the item value on its panel", () => {
    render(<BasicAccordion />);

    expect(getPanel(1)).toHaveAttribute("data-value", "item-b");
  });

  // -------------------------------------------------------------------------
  // Opening and closing
  // -------------------------------------------------------------------------

  it("single-mode: opening a second item closes the first", async () => {
    render(<BasicAccordion />);

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(getTriggers().map((t) => t.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
  });

  it("multiple-mode: opening a second item does not close the first", async () => {
    render(<BasicAccordion type="multiple" />);

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(getTriggers().map((t) => t.getAttribute("aria-expanded"))).toEqual(["true", "true"]);
  });

  it("Enter opens the focused item", async () => {
    render(<BasicAccordion />);

    await pressKey(getTrigger(0), "{Enter}");

    expect(getOpenStates()).toEqual([true, false]);
  });

  it("Space opens the focused item", async () => {
    render(<BasicAccordion />);

    await pressKey(getTrigger(0), " ");

    expect(getOpenStates()).toEqual([true, false]);
  });

  it("Enter on an open trigger toggles closed without focus moving away", async () => {
    render(<BasicAccordion />);

    await pressKey(getTrigger(0), "{Enter}");
    await pressKey(getTrigger(0), "{Enter}");

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it("Space on an open trigger toggles closed without focus moving away", async () => {
    render(<BasicAccordion />);

    await pressKey(getTrigger(0), " ");
    await pressKey(getTrigger(0), " ");

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it("ArrowDown does not toggle any panel", async () => {
    render(<ThreeItemAccordion />);

    await pressKey(getTrigger(0), "{ArrowDown}");

    expect(getOpenStates()).toEqual([false, false, false]);
  });

  it("user-initiated expand keeps focus on the trigger", async () => {
    render(<BasicAccordion />);
    getTrigger(0).focus();

    await userToggle(getTrigger(0));

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it("closed panel is hidden", () => {
    render(<BasicAccordion />);

    expect(getOpenStates()).toEqual([false, false]);
  });

  it("hides a closed panel with hidden=until-found once the element runs", async () => {
    render(<BasicAccordion />);
    await settle();

    expect(getPanel(0)).toHaveAttribute("hidden", "until-found");
  });

  it("defaultValue opens the matching item", async () => {
    render(<BasicAccordion defaultValue="item-b" />);
    await settle();

    expect(getOpenStates()).toEqual([false, true]);
  });

  it("opens the item whose panel find-in-page reveals", async () => {
    render(<BasicAccordion />);

    await revealByFindInPage(getPanel(1));

    expect(getTrigger(1)).toHaveAttribute("aria-expanded", "true");
  });

  // -------------------------------------------------------------------------
  // Semantics
  // -------------------------------------------------------------------------

  it("panel has no role=region", async () => {
    render(<ThreeItemAccordion />);
    await settle();

    expect(document.querySelectorAll('[role="region"]')).toHaveLength(0);
  });

  it("panel has no role=region when accordion has more than 6 items", async () => {
    const values = ["a", "b", "c", "d", "e", "f", "g"];
    render(
      <Accordion headingLevel={3}>
        {values.map((v) => (
          <Accordion.Item key={v} value={v}>
            <Accordion.Header>
              <Accordion.Trigger aria-label={`Section ${v}`} />
            </Accordion.Header>
            <Accordion.Panel>Panel {v}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>,
    );
    await settle();

    expect(document.querySelectorAll('[role="region"]')).toHaveLength(0);
  });

  it("panel has tabIndex=-1", () => {
    render(<BasicAccordion />);

    expect(getPanel(0)).toHaveAttribute("tabindex", "-1");
  });

  it("aria-expanded on the trigger starts out false", () => {
    render(<BasicAccordion type="single" value={undefined} />);

    expect(getTrigger(0)).toHaveAttribute("aria-expanded", "false");
  });

  it("aria-expanded on the trigger mirrors the open state", async () => {
    const { rerender } = render(<BasicAccordion type="single" value={undefined} />);

    rerender(<BasicAccordion type="single" value="item-a" />);
    await settle();

    expect(getTrigger(0)).toHaveAttribute("aria-expanded", "true");
  });

  // -------------------------------------------------------------------------
  // Disabled items
  // -------------------------------------------------------------------------

  it("disabled trigger is marked aria-disabled", () => {
    render(<ThreeItemAccordion middleDisabled />);

    expect(getTrigger(1)).toHaveAttribute("aria-disabled", "true");
  });

  it("a disabled item does not open on click", async () => {
    render(<ThreeItemAccordion middleDisabled />);

    await userToggle(getTrigger(1));

    expect(getOpenStates()).toEqual([false, false, false]);
  });

  it("disabled trigger's commandfor points at its own panel", () => {
    render(<ThreeItemAccordion middleDisabled />);

    expect(document.getElementById(getTrigger(1).getAttribute("commandfor") ?? "")).toBe(getPanel(1));
  });

  it("enabled triggers remain in the tab order", () => {
    render(<ThreeItemAccordion middleDisabled />);

    expect([getTrigger(0).tabIndex, getTrigger(2).tabIndex]).toEqual([0, 0]);
  });

  it("Tab reaches the disabled trigger, so keyboard users find the unavailable item", async () => {
    const user = userEvent.setup();
    render(<ThreeItemAccordion middleDisabled />);
    getTrigger(0).focus();

    await user.tab();

    expect(document.activeElement).toBe(getTrigger(1));
  });

  // -------------------------------------------------------------------------
  // Class names
  // -------------------------------------------------------------------------

  it("puts className on the accordion element", () => {
    render(
      <Accordion headingLevel={3} className="faq">
        <Accordion.Item value="a">
          <Accordion.Header>
            <Accordion.Trigger>A</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel A</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );

    expect(document.querySelector("artui-accordion")).toHaveClass("faq");
  });

  it("puts the Item className on the item's heading", () => {
    render(<StyledAccordion />);

    expect(document.querySelector("artui-accordion > h3")).toHaveClass("faq-item");
  });

  it("puts the Item className on the item's panel", () => {
    render(<StyledAccordion />);

    expect(getPanel(0)).toHaveClass("faq-item");
  });

  it("puts the Header className on the heading", () => {
    render(<StyledAccordion />);

    expect(document.querySelector("artui-accordion > h3")).toHaveClass("faq-heading");
  });

  it("puts the Trigger className on the button", () => {
    render(<StyledAccordion />);

    expect(getTrigger(0)).toHaveClass("faq-trigger");
  });

  it("puts the Panel className on the panel", () => {
    render(<StyledAccordion />);

    expect(getPanel(0)).toHaveClass("faq-panel");
  });

  // -------------------------------------------------------------------------
  // Misuse reports
  // -------------------------------------------------------------------------

  it("logs an Item with a Panel but no Header", async () => {
    render(
      <Accordion headingLevel={3}>
        <Accordion.Item value="x">
          <Accordion.Panel>Panel only</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    await settle();

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-accordion> [WCAG 1.3.1]: The panel \"x\" has no heading before it. Put the item's heading, holding its button, right before the panel.",
    );
  });

  it("logs a Header without a Trigger", async () => {
    render(
      <Accordion headingLevel={3}>
        <Accordion.Item value="x">
          <Accordion.Header>{null}</Accordion.Header>
          <Accordion.Panel>Panel</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    await settle();
    const panelId = getPanel(0).id;

    expect(errorSpy).toHaveBeenCalledWith(
      `[artui] <artui-accordion> [WCAG 4.1.2]: The heading of item "x" has no <button>. Put a <button type="button" commandfor="${panelId}" command="--toggle"> holding the title inside the heading.`,
    );
  });

  it("logs an Item without a Panel", async () => {
    render(
      <Accordion headingLevel={3}>
        <Accordion.Item value="x">
          <Accordion.Header>
            <Accordion.Trigger>Trigger only</Accordion.Trigger>
          </Accordion.Header>
        </Accordion.Item>
      </Accordion>,
    );
    await settle();

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-accordion> [WCAG 1.3.1]: Item 1 has no panel. Put the panel element, such as a <div>, right after its heading.",
    );
  });

  it("logs duplicate-values when two Items share the same value", async () => {
    render(
      <Accordion headingLevel={3}>
        <Accordion.Item value="dup">
          <Accordion.Header>
            <Accordion.Trigger>First</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel 1</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="dup">
          <Accordion.Header>
            <Accordion.Trigger>Second</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel 2</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    await settle();

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion>: data-value="dup" is used by more than one panel. Give each panel a unique data-value.',
    );
  });

  it("logs empty when Accordion renders with no Items", async () => {
    render(<Accordion headingLevel={3}>{null}</Accordion>);
    await settle();

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-accordion>: It has no items. Add a heading with a <button> inside for each item, followed by its panel.",
    );
  });

  it("reports a placeholder trigger name that only shows up at runtime", async () => {
    const placeholder = "" as never;
    render(
      <Accordion headingLevel={3}>
        <Accordion.Item value="x">
          <Accordion.Header>
            <Accordion.Trigger>{placeholder}</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Panel</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    await settle();

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion> [WCAG 4.1.2]: The button of item "x" has no accessible name. Add text, aria-label or aria-labelledby.',
    );
  });

  // -------------------------------------------------------------------------
  // Controlled and uncontrolled value
  // -------------------------------------------------------------------------

  it("controlled single value prop opens the matching item", async () => {
    render(<BasicAccordion type="single" value="item-a" />);
    await settle();

    expect(getOpenStates()).toEqual([true, false]);
  });

  it("controlled single value prop moves the open item when it changes", async () => {
    const { rerender } = render(<BasicAccordion type="single" value="item-a" />);
    await settle();

    rerender(<BasicAccordion type="single" value="item-b" />);
    await settle();

    expect(getOpenStates()).toEqual([false, true]);
  });

  it("controlled value hides the item it closes with hidden=until-found", async () => {
    const { rerender } = render(<BasicAccordion type="single" value="item-a" />);
    await settle();

    rerender(<BasicAccordion type="single" value="item-b" />);
    await settle();

    expect(getPanel(0)).toHaveAttribute("hidden", "until-found");
  });

  it("controlled multiple value array opens the correct items", async () => {
    const { rerender } = render(<BasicAccordion type="multiple" value={[]} />);
    await settle();

    rerender(<BasicAccordion type="multiple" value={["item-a", "item-b"]} />);
    await settle();

    expect(getOpenStates()).toEqual([true, true]);
  });

  it("onValueChange is called with the toggled value on user interaction", async () => {
    const onValueChange = vi.fn();
    render(<BasicAccordion onValueChange={onValueChange} />);

    await userToggle(getTrigger(0));

    expect(onValueChange).toHaveBeenCalledWith("item-a");
  });

  it("single-mode onValueChange reports opening an item, not closing it", async () => {
    const onValueChange = vi.fn();
    render(<BasicAccordion onValueChange={onValueChange} />);

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(0));

    expect(onValueChange.mock.calls).toEqual([["item-a"]]);
  });

  it("multiple-mode onValueChange receives every open value", async () => {
    const onValueChange = vi.fn();
    render(<BasicAccordion type="multiple" onValueChange={onValueChange} />);

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(onValueChange).toHaveBeenLastCalledWith(["item-a", "item-b"]);
  });

  it("onValueChange runs when find-in-page reveals an item", async () => {
    const onValueChange = vi.fn();
    render(<BasicAccordion onValueChange={onValueChange} />);

    await revealByFindInPage(getPanel(1));

    expect(onValueChange).toHaveBeenCalledWith("item-b");
  });

  it("onValueChange ignores a nested accordion", async () => {
    const onValueChange = vi.fn();
    render(
      <Accordion headingLevel={3} onValueChange={onValueChange} defaultValue="outer">
        <Accordion.Item value="outer">
          <Accordion.Header>
            <Accordion.Trigger>Outer</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <BasicAccordion headingLevel={4} />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const innerTrigger = document.querySelector<HTMLElement>("h4 > button") as HTMLElement;

    await userToggle(innerTrigger);

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("controlled value keeps an item the user opened while the page has not answered", async () => {
    render(<BasicAccordion type="single" value="item-a" />);
    await settle();

    await userToggle(getTrigger(1));

    expect(getOpenStates()).toEqual([false, true]);
  });

  // -------------------------------------------------------------------------
  // Server rendering and hydration
  // -------------------------------------------------------------------------

  describe("server rendering", () => {
    it("renders the heading, button and panel markup into the server HTML", () => {
      const html = parseServerHtml(renderToString(<BasicAccordion defaultValue="item-a" />));

      expect(
        html.querySelector('artui-accordion > h3 > button[type="button"][command="--toggle"][aria-expanded="true"]')
          ?.textContent,
      ).toBe("Section A");
    });

    it("marks a closed item's trigger aria-expanded=false in the server HTML", () => {
      const html = parseServerHtml(renderToString(<BasicAccordion defaultValue="item-a" />));

      expect(html.querySelectorAll("button")[1]?.getAttribute("aria-expanded")).toBe("false");
    });

    it("hides a closed panel in the server HTML", () => {
      const html = parseServerHtml(renderToString(<BasicAccordion defaultValue="item-a" />));

      expect(getOpenStates(html)).toEqual([true, false]);
    });

    // React 19 renders `hidden` as a boolean, whatever string it gets.
    it("hides a closed panel with plain hidden in the server HTML", () => {
      const html = parseServerHtml(renderToString(<BasicAccordion />));

      expect(html.querySelector("[data-value]")?.getAttribute("hidden")).toBe("");
    });

    it("switches a closed panel to hidden=until-found once the element upgrades the server HTML", async () => {
      const container = await renderServerHtml(<BasicAccordion />);

      expect(container.querySelector("[data-value]")).toHaveAttribute("hidden", "until-found");
    });

    it("keeps every item open that defaultValue lists when the element upgrades", async () => {
      const container = await renderServerHtml(
        <BasicAccordion type="multiple" defaultValue={["item-a", "item-b"]} />,
      );

      expect(getOpenStates(container)).toEqual([true, true]);
    });

    it("keeps a single item open that defaultValue lists when the element upgrades", async () => {
      const container = await renderServerHtml(
        <Accordion headingLevel={3} defaultValue="only">
          <Accordion.Item value="only">
            <Accordion.Header>
              <Accordion.Trigger>Only</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>,
      );

      expect(getOpenStates(container)).toEqual([true]);
    });

    it("renders className as the class of the accordion element", () => {
      const html = renderToString(
        <Accordion headingLevel={3} className="faq">
          <Accordion.Item value="a">
            <Accordion.Header>
              <Accordion.Trigger>A</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>Panel A</Accordion.Panel>
          </Accordion.Item>
        </Accordion>,
      );

      expect(html).toMatch(/^<artui-accordion [^>]*class="faq"/);
    });

    it("hydrates server HTML without a recoverable error", async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<ThreeItemAccordion middleDisabled />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it("hydrates without an attribute mismatch warning", async () => {
      await hydrate(<ThreeItemAccordion middleDisabled />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it("hydrates an accordion with an open item without a warning", async () => {
      await hydrate(<BasicAccordion type="multiple" defaultValue={["item-b"]} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it("keeps the server-rendered nodes through hydration", async () => {
      const ui = <ThreeItemAccordion middleDisabled />;
      const container = await renderServerHtml(ui);
      const serverPanel = container.querySelector("[data-value]");

      await hydrate(ui, { container });

      expect(container.querySelector("[data-value]")).toBe(serverPanel);
    });
  });
});
