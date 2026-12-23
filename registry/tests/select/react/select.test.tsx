import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Select } from "../../../components/select/react/select";
import { flush, hydrate, withinShadow } from "../../helpers";

import type { ReactElement } from "react";

// ---------------------------------------------------------------------------
// Helpers: multi mode
// ---------------------------------------------------------------------------

function BasicSelect({
  value,
  defaultValue,
  onValueChange = vi.fn(),
  open,
  onOpenChange,
  disabled,
}: {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (v: readonly string[]) => void;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Select
      multiple
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      open={open}
      onOpenChange={onOpenChange}
      disabled={disabled}
    >
      <Select.Control aria-label="Countries" />
      <Select.Content>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
        <Select.Option value="fr" disabled>
          France
        </Select.Option>
      </Select.Content>
    </Select>
  );
}

/** Renders, then lets the element draw its UI. */
async function renderSelect(ui: ReactElement) {
  const result = render(ui);
  await flush();
  return result;
}

// The multi-select UI lives in the element's shadow root, which `screen`
// queries and `document.activeElement` don't reach into.
function host(): HTMLElement {
  return document.querySelector("artui-select") as HTMLElement;
}

function shadow(): ShadowRoot {
  return host().shadowRoot as ShadowRoot;
}

function trigger(name = "Countries"): HTMLElement {
  return withinShadow(host()).getByRole("button", { name });
}

function liveRegion(): Element | null {
  return shadow().querySelector('[aria-live="polite"]');
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

describe("Select", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  // -------------------------------------------------------------------------
  // AC5: trigger aria-haspopup="listbox"
  // -------------------------------------------------------------------------

  it("AC5: trigger has aria-haspopup=listbox", async () => {
    await renderSelect(<BasicSelect />);
    expect(trigger()).toHaveAttribute("aria-haspopup", "listbox");
  });

  // -------------------------------------------------------------------------
  // AC6: trigger aria-expanded
  // -------------------------------------------------------------------------

  it("AC6: trigger has aria-expanded=false when listbox is closed", async () => {
    await renderSelect(<BasicSelect />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("AC6: trigger has aria-expanded=true when listbox is open", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  // -------------------------------------------------------------------------
  // AC7: listbox role + aria-multiselectable
  // -------------------------------------------------------------------------

  it("AC7: listbox container has role=listbox and aria-multiselectable=true", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
  });

  // -------------------------------------------------------------------------
  // AC8: each option has role=option + aria-selected
  // -------------------------------------------------------------------------

  it("AC8: each option has role=option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getAllByRole("option")).toHaveLength(3);
  });

  it("AC8: unselected option has aria-selected=false", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "false");
  });

  it("AC8: selected option has aria-selected=true", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "true");
  });

  it("AC8: aria-selected is always present (true or false), never omitted", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    const states = withinShadow(host())
      .getAllByRole("option")
      .map((option) => option.getAttribute("aria-selected"));
    expect(states).toEqual(["false", "false", "false"]);
  });

  // -------------------------------------------------------------------------
  // AC9: chip remove buttons have accessible names
  // -------------------------------------------------------------------------

  it("AC9: remove button has aria-label naming the option being removed", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    expect(withinShadow(host()).getByRole("button", { name: "Remove Belgium" })).toBeInTheDocument();
  });

  it("AC9: remove button label updates when selection changes", async () => {
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} />);
    const names = withinShadow(host())
      .getAllByRole("button", { name: /^Remove / })
      .map((button) => button.getAttribute("aria-label"));
    expect(names).toEqual(["Remove Belgium", "Remove Netherlands"]);
  });

  it("AC9: removeLabel prop on Control customises the remove button accessible name", async () => {
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Pays" removeLabel={(label) => `Supprimer ${label}`} />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(withinShadow(host()).getByRole("button", { name: "Supprimer Belgium" })).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // AC1: selection communicated outside the listbox
  // -------------------------------------------------------------------------

  it("AC1: selected chips are rendered in the control when listbox is closed", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    expect(shadow().querySelector(".artui-select-tag-label")?.textContent).toBe("Belgium");
  });

  it("AC1: aria-live region receives announcement when option is toggled on", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    await flush();
    expect(liveRegion()?.textContent).toMatch(/Belgium added/);
  });

  it("AC1: field shows placeholder when nothing is selected", async () => {
    await renderSelect(<BasicSelect />);
    expect(shadow().querySelector(".artui-select-field")).toHaveTextContent("Select options");
  });

  it("AC1: placeholder is hidden when chips are present", async () => {
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} />);
    expect(shadow().querySelector(".artui-select-field")).not.toHaveTextContent("Select options");
  });

  // -------------------------------------------------------------------------
  // AC2: keyboard: Arrow Up/Down + Space/Enter toggle without closing
  // -------------------------------------------------------------------------

  it("AC2: ArrowDown moves focus to next option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}");
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole("option", { name: /Netherlands/ }));
  });

  it("AC2: ArrowUp moves focus to previous option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowUp}");
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
  });

  it("AC2: ArrowDown does not wrap at last focusable option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    const netherlands = withinShadow(host()).getByRole("option", { name: /Netherlands/ });
    netherlands.focus();
    await user.keyboard("{ArrowDown}");
    expect(shadow().activeElement).toBe(netherlands);
  });

  it("AC2: ArrowUp does not wrap at first option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    const first = withinShadow(host()).getAllByRole("option")[0];
    first?.focus();
    await user.keyboard("{ArrowUp}");
    expect(shadow().activeElement).toBe(first);
  });

  it("AC2: Space toggles selection of focused option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    withinShadow(host()).getByRole("option", { name: /Belgium/ }).focus();
    await user.keyboard(" ");
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "true");
  });

  it("AC2: Space keeps the listbox open", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    withinShadow(host()).getByRole("option", { name: /Belgium/ }).focus();
    await user.keyboard(" ");
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("AC2: Enter toggles selection of focused option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    withinShadow(host()).getByRole("option", { name: /Belgium/ }).focus();
    await user.keyboard("{Enter}");
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "true");
  });

  it("AC2: Enter keeps the listbox open", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    withinShadow(host()).getByRole("option", { name: /Belgium/ }).focus();
    await user.keyboard("{Enter}");
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("AC2: Space deselects a selected option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    await user.click(trigger());
    withinShadow(host()).getByRole("option", { name: /Belgium/ }).focus();
    await user.keyboard(" ");
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "false");
  });

  // -------------------------------------------------------------------------
  // AC3: Escape closes + returns focus to trigger
  // -------------------------------------------------------------------------

  it("AC3: Escape closes the listbox", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("AC3: Escape returns focus to the trigger button", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(shadow().activeElement).toBe(trigger());
  });

  // -------------------------------------------------------------------------
  // AC4: visible focus indicators (structural check via CSS classes)
  // -------------------------------------------------------------------------

  it("AC4: trigger has artui-select-trigger class for styling focus-visible", async () => {
    await renderSelect(<BasicSelect />);
    expect(trigger()).toHaveClass("artui-select-trigger");
  });

  it("AC4: control field has artui-select-control class", async () => {
    await renderSelect(<BasicSelect />);
    expect(shadow().querySelector(".artui-select-control")).toBeInTheDocument();
  });

  it("AC4: options have artui-select-option class for styling focus-visible", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getAllByRole("option")[0]).toHaveClass("artui-select-option");
  });

  it("AC4: tag remove button has artui-select-tag-remove class for styling focus-visible", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    expect(withinShadow(host()).getByRole("button", { name: "Remove Belgium" })).toHaveClass("artui-select-tag-remove");
  });

  // -------------------------------------------------------------------------
  // Open / close lifecycle
  // -------------------------------------------------------------------------

  it("does not render listbox when closed", async () => {
    await renderSelect(<BasicSelect />);
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("shows listbox on trigger click", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("closes listbox on second trigger click", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.click(trigger());
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("opens listbox when the field is clicked", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(shadow().querySelector(".artui-select-field") as HTMLElement);
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("closes listbox when the field is clicked again", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    const field = shadow().querySelector(".artui-select-field") as HTMLElement;
    await user.click(field);
    await user.click(field);
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("opens listbox with ArrowDown on trigger", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("opens listbox with ArrowUp on trigger", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    trigger().focus();
    await user.keyboard("{ArrowUp}");
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("closes listbox when clicking outside", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <div>
        <button type="button">Outside</button>
        <BasicSelect />
      </div>,
    );
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("keeps the listbox open when the window scrolls", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    fireEvent.scroll(window);
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("renders the open listbox as a fixed overlay so the page does not reflow", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("listbox")).toHaveStyle({ position: "fixed" });
  });

  // user-event's Tab doesn't cross into a shadow root, so this checks the DOM
  // order that tab order follows.
  it("places the clear-all button before the trigger in tab order", async () => {
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" showClearAll />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
          <Select.Option value="nl">Netherlands</Select.Option>
        </Select.Content>
      </Select>,
    );
    const clearAll = withinShadow(host()).getByRole("button", { name: "Clear all selections" });
    expect(clearAll.compareDocumentPosition(trigger()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the listbox open when Enter is pressed on the trigger while open", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    fireEvent.keyDown(trigger(), { key: "Enter" });
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("keeps the listbox open when Space is pressed on the trigger while open", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    fireEvent.keyDown(trigger(), { key: " " });
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("returns focus to the trigger when a non-Escape close orphans focus", async () => {
    const { rerender } = await renderSelect(<BasicSelect open />);
    withinShadow(host()).getAllByRole("option")[0]?.focus();
    rerender(<BasicSelect open={false} />);
    await flush();
    expect(shadow().activeElement).toBe(trigger());
  });

  // -------------------------------------------------------------------------
  // Focus management
  // -------------------------------------------------------------------------

  it("moves focus to the first option when listbox opens", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(shadow().activeElement).toBe(withinShadow(host()).getAllByRole("option")[0]);
  });

  it("removes last chip with Backspace and focuses trigger when selection becomes empty", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    fireEvent.keyDown(trigger(), { key: "Backspace" });
    expect(shadow().activeElement).toBe(trigger());
  });

  // -------------------------------------------------------------------------
  // Home / End keys
  // -------------------------------------------------------------------------

  it("Home moves focus to first option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Home}");
    expect(shadow().activeElement).toBe(withinShadow(host()).getAllByRole("option")[0]);
  });

  it("End moves focus to last focusable option", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{End}");
    // Netherlands is the last focusable option; France is disabled and excluded.
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole("option", { name: /Netherlands/ }));
  });

  // -------------------------------------------------------------------------
  // Typeahead
  // -------------------------------------------------------------------------

  it("typeahead jumps to first option matching typed character", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("n");
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole("option", { name: /Netherlands/ }));
  });

  // -------------------------------------------------------------------------
  // Disabled option
  // -------------------------------------------------------------------------

  it("disabled option has aria-disabled=true", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("option", { name: /France/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("disabled option click does not update selection", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /France/ }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("ArrowDown skips disabled options in the focusable list", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}"); // Belgium -> Netherlands
    await user.keyboard("{ArrowDown}"); // Netherlands -> Netherlands (no-wrap; France excluded)
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole("option", { name: /Netherlands/ }));
  });

  // -------------------------------------------------------------------------
  // Backspace removes last chip
  // -------------------------------------------------------------------------

  it("Backspace on trigger removes last selected chip via onValueChange", async () => {
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} onValueChange={onValueChange} />);
    fireEvent.keyDown(trigger(), { key: "Backspace" });
    expect(onValueChange).toHaveBeenCalledWith(["be"]);
  });

  it("Backspace does nothing when no chips are selected", async () => {
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect onValueChange={onValueChange} />);
    fireEvent.keyDown(trigger(), { key: "Backspace" });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Chip remove button
  // -------------------------------------------------------------------------

  it("clicking a chip remove button calls onValueChange without that value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} onValueChange={onValueChange} />);
    await user.click(withinShadow(host()).getByRole("button", { name: "Remove Belgium" }));
    expect(onValueChange).toHaveBeenCalledWith(["nl"]);
  });

  it("chip remove button is disabled when the root is disabled", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} disabled />);
    expect(withinShadow(host()).getByRole("button", { name: "Remove Belgium" })).toBeDisabled();
  });

  // -------------------------------------------------------------------------
  // Disabled root
  // -------------------------------------------------------------------------

  it("trigger is disabled when root disabled prop is true", async () => {
    await renderSelect(<BasicSelect disabled />);
    expect(trigger()).toBeDisabled();
  });

  it("disabled trigger click does not open listbox", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect disabled />);
    await user.click(trigger());
    expect(withinShadow(host()).queryByRole("listbox")).not.toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Selection state
  // -------------------------------------------------------------------------

  it("onValueChange is called with toggled-on value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(onValueChange).toHaveBeenCalledWith(["be"]);
  });

  it("onValueChange is called with toggled-off value removed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect defaultValue={["be"]} onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(onValueChange).toHaveBeenCalledWith([]);
  });

  it("multiple options can be selected simultaneously", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    await user.click(withinShadow(host()).getByRole("option", { name: /Netherlands/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(["be", "nl"]);
  });

  // -------------------------------------------------------------------------
  // Controlled mode
  // -------------------------------------------------------------------------

  it("reflects controlled value as aria-selected on options", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect value={["nl"]} onValueChange={vi.fn()} />);
    await user.click(trigger());
    const states = withinShadow(host())
      .getAllByRole("option")
      .map((option) => option.getAttribute("aria-selected"));
    expect(states).toEqual(["false", "true", "false"]);
  });

  // The native <select> holds the selection, so values come in option order,
  // not in the order they were clicked.
  it("calls onValueChange when selection is toggled in controlled mode", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(<BasicSelect value={["nl"]} onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(onValueChange).toHaveBeenCalledWith(["be", "nl"]);
  });

  it("keeps the controlled value when the owner does not accept a change", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect value={["nl"]} onValueChange={vi.fn()} />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveAttribute("aria-selected", "false");
  });

  it("redraws the chips when the controlled value changes from outside", async () => {
    const { rerender } = await renderSelect(<BasicSelect value={["be"]} onValueChange={vi.fn()} />);
    rerender(<BasicSelect value={["nl"]} onValueChange={vi.fn()} />);
    await flush();
    expect(withinShadow(host()).getByRole("button", { name: "Remove Netherlands" })).toBeInTheDocument();
  });

  it("clears the chips when the controlled value becomes empty", async () => {
    const { rerender } = await renderSelect(<BasicSelect value={["be"]} onValueChange={vi.fn()} />);
    rerender(<BasicSelect value={[]} onValueChange={vi.fn()} />);
    await flush();
    expect(withinShadow(host()).queryByRole("button", { name: /^Remove/ })).not.toBeInTheDocument();
  });

  it("selects a controlled value that contains a space", async () => {
    await renderSelect(
      <Select multiple value={["new york"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Cities" />
        <Select.Content>
          <Select.Option value="new york">New York</Select.Option>
          <Select.Option value="york">York</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(withinShadow(host()).getByRole("button", { name: "Remove New York" })).toBeInTheDocument();
  });

  it("controlled open=true renders the listbox immediately", async () => {
    await renderSelect(<BasicSelect open={true} onOpenChange={vi.fn()} />);
    expect(withinShadow(host()).getByRole("listbox")).toBeInTheDocument();
  });

  it("calls onOpenChange(true) when the trigger opens the listbox", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    await renderSelect(<BasicSelect onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("calls onOpenChange(false) on Escape in controlled mode", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    await renderSelect(<BasicSelect open={true} onOpenChange={onOpenChange} />);
    withinShadow(host()).getAllByRole("option")[0]?.focus();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // -------------------------------------------------------------------------
  // aria-controls wiring
  // -------------------------------------------------------------------------

  it("trigger aria-controls points to the listbox element", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    const listboxId = trigger().getAttribute("aria-controls") ?? "";
    expect(shadow().getElementById(listboxId)).toHaveAttribute("role", "listbox");
  });

  // -------------------------------------------------------------------------
  // aria-labelledby on listbox
  // -------------------------------------------------------------------------

  it("listbox is aria-labelledby the trigger", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("listbox")).toHaveAttribute("aria-labelledby", trigger().id);
  });

  // -------------------------------------------------------------------------
  // CSS classes
  // -------------------------------------------------------------------------

  it("listbox has artui-select-content class", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("listbox")).toHaveClass("artui-select-content");
  });

  it("selected option has artui-select-option--selected class", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).toHaveClass("artui-select-option--selected");
  });

  it("unselected option does not have artui-select-option--selected class", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("option", { name: /Belgium/ })).not.toHaveClass("artui-select-option--selected");
  });

  // -------------------------------------------------------------------------
  // Dev overlays: the element reports misuse as `[artui] <artui-select> [WCAG x]: message`
  // and marks itself with data-artui-error.
  // -------------------------------------------------------------------------

  it("reports empty Content with WCAG 1.3.1", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Test" />
        <Select.Content>{false}</Select.Content>
      </Select>,
    );
    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-select> [WCAG 1.3.1]: The <select> has no options. Add at least one <option>.",
    );
  });

  it("reports a whitespace-only option label with WCAG 1.3.1", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Test" />
        <Select.Content>
          <Select.Option value="empty">{"  "}</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 1.3.1]: The option with value="empty" has no text. Give it a label people can read.',
    );
  });

  it("reports duplicate option values with WCAG 4.1.2", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Test" />
        <Select.Content>
          <Select.Option value="x">Option X</Select.Option>
          <Select.Option value="x">Option X duplicate</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 4.1.2]: More than one option has value="x". Give each option a unique value.',
    );
  });

  it("an empty option label marks the element with a visible error", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Test" />
        <Select.Content>
          <Select.Option value="empty">{""}</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(host()).toHaveAttribute("data-artui-error");
  });

  it("empty Content marks the element with a visible error", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Test" />
        <Select.Content>{false}</Select.Content>
      </Select>,
    );
    expect(host()).toHaveAttribute("data-artui-error");
  });

  it("reports a name that only turns out to be empty at runtime", async () => {
    const blank = " " as never;
    await renderSelect(
      <Select aria-label={blank} onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 4.1.2]: The <select> is named "" by its aria-label, which says nothing. Write a name that says what it is for.',
    );
  });

  it("does not report a correctly used select", async () => {
    await renderSelect(<BasicSelect />);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("reports a visible label next to an aria-label", async () => {
    const label = "Countries" as never;
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label={label}>Pick countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-select> [WCAG 2.5.3]: The <select> has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.",
    );
  });

  // -------------------------------------------------------------------------
  // Uncontrolled / defaultValue
  // -------------------------------------------------------------------------

  it("defaultValue initializes selection in uncontrolled mode", async () => {
    await renderSelect(<BasicSelect defaultValue={["nl"]} />);
    expect(withinShadow(host()).getByRole("button", { name: "Remove Netherlands" })).toBeInTheDocument();
  });

  it("selection updates in uncontrolled mode without external state", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(withinShadow(host()).getByRole("button", { name: "Remove Belgium" })).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Control accessible name variants
  // -------------------------------------------------------------------------

  it("Control accepts aria-labelledby for accessible name", async () => {
    await renderSelect(
      <div>
        <span id="lbl">Select countries</span>
        <Select multiple onValueChange={vi.fn()}>
          <Select.Control aria-labelledby="lbl" />
          <Select.Content>
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Content>
        </Select>
      </div>,
    );
    expect(trigger("Select countries")).toBeInTheDocument();
  });

  it("Control accepts children as accessible name", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control>Pick countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(trigger("Pick countries")).toBeInTheDocument();
  });

  it("Control children render as a visible label for the select", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control>Pick countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(screen.getByText("Pick countries")).toBeVisible();
  });

  it("Control children render the label inside the element", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control>Pick countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(screen.getByText("Pick countries").parentElement).toBe(host());
  });

  it("focuses the trigger when the Control label is clicked", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control>Pick countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    await user.click(screen.getByText("Pick countries"));
    expect(shadow().activeElement).toBe(trigger("Pick countries"));
  });

  it("finds Control and Content inside a fragment", async () => {
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <>
          <Select.Control aria-label="Countries" />
          <Select.Content>
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Content>
        </>
      </Select>,
    );
    expect(withinShadow(host()).getByRole("button", { name: "Remove Belgium" })).toBeInTheDocument();
  });

  it("renames the trigger when the Control children change", async () => {
    function Labelled({ label }: { label: string }) {
      return (
        <Select multiple onValueChange={vi.fn()}>
          <Select.Control>{label}</Select.Control>
          <Select.Content>
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Content>
        </Select>
      );
    }
    const { rerender } = await renderSelect(<Labelled label="Pick countries" />);
    rerender(<Labelled label="Kies landen" />);
    await flush();
    expect(trigger("Kies landen")).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Live region announces deselection
  // -------------------------------------------------------------------------

  it("live region announces when a chip is removed via remove button", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    await user.click(withinShadow(host()).getByRole("button", { name: "Remove Belgium" }));
    await flush();
    expect(liveRegion()?.textContent).toMatch(/Belgium removed/);
  });

  it("live region announces when Backspace removes last chip", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    fireEvent.keyDown(trigger(), { key: "Backspace" });
    await flush();
    expect(liveRegion()?.textContent).toMatch(/Belgium removed/);
  });

  // -------------------------------------------------------------------------
  // Single mode
  // -------------------------------------------------------------------------

  it("single mode renders a native <select> element", async () => {
    await renderSelect(
      <Select aria-label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("single mode: the native select stays in view", async () => {
    await renderSelect(
      <Select aria-label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" }).assignedSlot).not.toBeNull();
  });

  it("single mode: label names the native select", async () => {
    await renderSelect(
      <Select label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("single mode: label renders a <label> inside the element", async () => {
    await renderSelect(
      <Select label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByText("Country").parentElement).toBe(host());
  });

  it("single mode: the label has the artui-select-label class", async () => {
    await renderSelect(
      <Select label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByText("Country")).toHaveClass("artui-select-label");
  });

  it("single mode: clicking the label focuses the native select", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    await user.click(screen.getByText("Country"));
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveFocus();
  });

  it("single mode: label leaves the element without a dev error", async () => {
    await renderSelect(
      <Select label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(host()).not.toHaveAttribute("data-artui-error");
  });

  it("single mode: aria-label is forwarded to the native select", async () => {
    await renderSelect(
      <Select aria-label="Country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveAttribute("aria-label", "Country");
  });

  it("single mode: aria-labelledby is forwarded to the native select", async () => {
    await renderSelect(
      <div>
        <span id="country-label">Country</span>
        <Select aria-labelledby="country-label" onValueChange={vi.fn()}>
          <Select.Option value="be">Belgium</Select.Option>
        </Select>
      </div>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveAttribute(
      "aria-labelledby",
      "country-label",
    );
  });

  it("single mode: selecting an option calls onValueChange with a string", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(
      <Select aria-label="Country" onValueChange={onValueChange}>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select>,
    );
    await user.selectOptions(screen.getByRole("combobox", { name: "Country" }), "nl");
    expect(onValueChange).toHaveBeenCalledWith("nl");
  });

  it("single mode: controlled value prop reflects selection on the native select", async () => {
    await renderSelect(
      <Select aria-label="Country" value="nl" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveValue("nl");
  });

  it("single mode: name prop is forwarded to the native select", async () => {
    await renderSelect(
      <Select aria-label="Country" name="country" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveAttribute("name", "country");
  });

  it("single mode: disabled prop disables the native select", async () => {
    await renderSelect(
      <Select aria-label="Country" disabled onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toBeDisabled();
  });

  it("single mode: defaultValue initializes the native select selection", async () => {
    await renderSelect(
      <Select aria-label="Country" defaultValue="nl" onValueChange={vi.fn()}>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveValue("nl");
  });

  // -------------------------------------------------------------------------
  // Group: multi mode
  // -------------------------------------------------------------------------

  it("Group renders with role=group in the custom panel", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux">
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("group")).toBeInTheDocument();
  });

  it("Group has aria-label matching the label prop", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux">
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    await user.click(trigger());
    expect(withinShadow(host()).getByRole("group")).toHaveAttribute("aria-label", "Benelux");
  });

  it("Group header label text is visible in the panel", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux">
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    await user.click(trigger());
    expect(shadow().querySelector(".artui-select-group-label")?.textContent).toBe("Benelux");
  });

  it("Group header is aria-hidden=true", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux">
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    await user.click(trigger());
    expect(shadow().querySelector(".artui-select-group-label")).toHaveAttribute("aria-hidden", "true");
  });

  it("Options inside a disabled Group have a disabled optgroup in the native select", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux" disabled>
            <Select.Option value="be">Belgium</Select.Option>
            <Select.Option value="nl">Netherlands</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    expect(document.querySelector("optgroup[label='Benelux']")).toHaveAttribute("disabled");
  });

  it("Group renders as optgroup in the native hidden select", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Group label="Benelux">
            <Select.Option value="be">Belgium</Select.Option>
          </Select.Group>
        </Select.Content>
      </Select>,
    );
    expect(document.querySelector("optgroup[label='Benelux']")).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Clear-all: multi mode (via Control)
  // -------------------------------------------------------------------------

  it("clear-all button is not rendered when showClearAll is absent", async () => {
    await renderSelect(<BasicSelect defaultValue={["be"]} />);
    expect(withinShadow(host()).queryByRole("button", { name: "Clear all selections" })).not.toBeInTheDocument();
  });

  it("clear-all button is not rendered when showClearAll=true but nothing is selected", async () => {
    await renderSelect(
      <Select multiple onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" showClearAll />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(withinShadow(host()).queryByRole("button", { name: "Clear all selections" })).not.toBeInTheDocument();
  });

  it("clear-all button is rendered when showClearAll=true and selection exists", async () => {
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" showClearAll />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(withinShadow(host()).getByRole("button", { name: "Clear all selections" })).toBeInTheDocument();
  });

  it("clicking clear-all calls onValueChange with empty array", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    await renderSelect(
      <Select multiple defaultValue={["be", "nl"]} onValueChange={onValueChange}>
        <Select.Control aria-label="Countries" showClearAll />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
          <Select.Option value="nl">Netherlands</Select.Option>
        </Select.Content>
      </Select>,
    );
    await user.click(withinShadow(host()).getByRole("button", { name: "Clear all selections" }));
    expect(onValueChange).toHaveBeenCalledWith([]);
  });

  it("clicking clear-all updates live region to All selections cleared", async () => {
    const user = userEvent.setup();
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Countries" showClearAll />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    await user.click(withinShadow(host()).getByRole("button", { name: "Clear all selections" }));
    await flush();
    expect(liveRegion()?.textContent).toMatch(/All selections cleared/);
  });

  it("clearAllLabel prop on Control customizes the clear-all button accessible name", async () => {
    await renderSelect(
      <Select multiple defaultValue={["be"]} onValueChange={vi.fn()}>
        <Select.Control aria-label="Pays" showClearAll clearAllLabel="Tout effacer" />
        <Select.Content>
          <Select.Option value="be">Belgique</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(withinShadow(host()).getByRole("button", { name: "Tout effacer" })).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Native select in multi mode: the form control behind the UI
  // -------------------------------------------------------------------------

  // No slot shows the <select>, so it is out of view, out of the tab order and
  // out of the accessibility tree, while it still submits with its form.
  it("keeps the native select out of view in multi mode", async () => {
    await renderSelect(<BasicSelect />);
    expect(host().querySelector("select")?.assignedSlot).toBeNull();
  });

  it("native select reflects current multi selection", async () => {
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} />);
    const select = host().querySelector("select") as HTMLSelectElement;
    expect(Array.from(select.selectedOptions, (option) => option.value)).toEqual(["be", "nl"]);
  });

  // -------------------------------------------------------------------------
  // Bug fix: trigger is first tab stop (WCAG 2.1.1 / 2.4.3)
  // -------------------------------------------------------------------------

  it("trigger receives focus before chip remove buttons in tab order (DOM order)", async () => {
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} />);
    const firstRemoveButton = shadow().querySelector(".artui-select-tag-remove") as HTMLElement;
    expect(trigger().compareDocumentPosition(firstRemoveButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // -------------------------------------------------------------------------
  // Bug fix: trigger aria-describedby announces selection summary (WCAG 1.3.1)
  // -------------------------------------------------------------------------

  it("trigger aria-describedby resolves to text listing selected option labels", async () => {
    await renderSelect(<BasicSelect defaultValue={["be", "nl"]} />);
    const descId = trigger().getAttribute("aria-describedby") ?? "";
    expect(shadow().getElementById(descId)?.textContent).toBe("2 selected: Belgium, Netherlands");
  });

  it("trigger aria-describedby description says none selected when empty", async () => {
    await renderSelect(<BasicSelect />);
    const descId = trigger().getAttribute("aria-describedby") ?? "";
    expect(shadow().getElementById(descId)?.textContent).toMatch(/None selected/i);
  });

  it("trigger aria-describedby description updates when selection changes", async () => {
    const user = userEvent.setup();
    await renderSelect(<BasicSelect />);
    const descId = trigger().getAttribute("aria-describedby") ?? "";
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole("option", { name: /Belgium/ }));
    expect(shadow().getElementById(descId)?.textContent).toMatch(/Belgium/);
  });

  // -------------------------------------------------------------------------
  // Server rendering and hydration
  // -------------------------------------------------------------------------

  it("renders a working native select into the server HTML (single)", () => {
    const html = renderToString(
      <Select aria-label="Country" name="country" defaultValue="nl">
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select>,
    );
    expect(html).toBe(
      '<artui-select><select name="country" aria-label="Country"><option value="be">Belgium</option><option value="nl" selected="">Netherlands</option></select></artui-select>',
    );
  });

  it("renders a working native select multiple into the server HTML (multi)", () => {
    const html = renderToString(<BasicSelect defaultValue={["be"]} />);
    expect(html).toMatch(
      /<select multiple="" id="[^"]+" aria-label="Countries"><option value="be" selected="">Belgium<\/option><option value="nl">Netherlands<\/option><option value="fr" disabled="">France<\/option><\/select>/,
    );
  });

  it("renders the label of a single select into the server HTML", () => {
    const html = renderToString(
      <Select label="Country" name="country">
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );
    expect(html).toMatch(
      /^<artui-select><label for="([^"]+)" slot="label" class="artui-select-label">Country<\/label><select id="\1" name="country">/,
    );
  });

  it("renders the Control label inside the element in the server HTML", () => {
    const html = renderToString(
      <Select multiple>
        <Select.Control>Countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );
    expect(html).toMatch(
      /^<artui-select><label for="([^"]+)" slot="label" class="artui-select-label">Countries<\/label><select multiple="" id="\1">/,
    );
  });

  it("hydrates a labelled single select without a mismatch warning", async () => {
    await hydrate(
      <Select label="Country" defaultValue="be">
        <Select.Option value="be">Belgium</Select.Option>
      </Select>,
    );

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("hydrates a labelled multi select without a mismatch warning", async () => {
    await hydrate(
      <Select multiple defaultValue={["be"]}>
        <Select.Control>Countries</Select.Control>
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
        </Select.Content>
      </Select>,
    );

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("hydrates server HTML without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<BasicSelect defaultValue={["be"]} />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("hydrates server HTML without a mismatch warning", async () => {
    await hydrate(<BasicSelect value={["be"]} open />);

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
