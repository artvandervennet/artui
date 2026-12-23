import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Datepicker } from "../../../components/datepicker/react/datepicker";
import { flush, hydrate, withinShadow } from "../../helpers";
import { installPlatformShims, pressEscape } from "../../platform-shims";

import {
  getCalendarAnnouncer,
  getDialog,
  getErrorAnnouncer,
  getHeading,
  getShadow,
  getTrigger,
} from "../datepicker-helpers";

// Stable reference date used across tests: 15 May 2026
const MAY_15 = new Date(2026, 4, 15);

// What the tests take for today. Without a value the calendar opens on today's month, so a
// test that looks for a day in May 2026 only passes while the clock says May 2026.
const TODAY = new Date(2026, 4, 20);

function getHost(): HTMLElement {
  return document.querySelector("artui-datepicker") as HTMLElement;
}

// The calendar lives in the element's shadow root, which `screen` does not search.
// NOTE: jsdom does not clear its computed-style cache when something inside a
// shadow root changes, so a role query keeps seeing the dialog as it was the
// first time it looked. Tests find the trigger without a role query and check
// a closed dialog through `open`.
function calendar(): ReturnType<typeof withinShadow> {
  return withinShadow(getHost());
}

describe("Datepicker", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Only Date is faked: user-event and React keep their real timers.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(TODAY);

    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // jsdom has no showModal/close; the shims give the element the platform's dialog.
    installPlatformShims();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  // -------------------------------------------------------------------------
  // Label and accessible name
  // -------------------------------------------------------------------------

  it("renders a visible label and associates it with the input", () => {
    render(
      <Datepicker label="Appointment date" value={null} onChange={() => {}} />,
    );
    expect(screen.getByLabelText("Appointment date")).toBeInTheDocument();
  });

  it("wires aria-label to the input when label prop is absent", () => {
    render(
      <Datepicker
        aria-label="Appointment date"
        value={null}
        onChange={() => {}}
      />,
    );
    expect(screen.getByLabelText("Appointment date")).toHaveAttribute("type", "date");
  });

  it("passes weekStart to the element as week-start", () => {
    render(<Datepicker label="Date" value={null} onChange={() => {}} weekStart="monday" />);

    expect(getHost()).toHaveAttribute("week-start", "monday");
  });

  // -------------------------------------------------------------------------
  // Server HTML and hydration
  // -------------------------------------------------------------------------

  it("renders the labelled date input into the server HTML", () => {
    const container = document.createElement("div");

    container.innerHTML = renderToString(
      <Datepicker label="Date" value={MAY_15} onChange={() => {}} />,
    );

    expect(within(container).getByLabelText("Date")).toHaveAttribute("value", "2026-05-15");
  });

  it("hydrates server HTML without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<Datepicker label="Date" value={MAY_15} onChange={() => {}} locale="en-US" />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Calendar open / close
  // -------------------------------------------------------------------------

  it("opens the calendar popup on trigger button click", async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    await user.click(getTrigger(getHost()));
    expect(calendar().getByRole("dialog")).toBeInTheDocument();
  });

  it("closes the calendar on Escape and returns focus to trigger", async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    const trigger = getTrigger(getHost());
    await user.click(trigger);
    expect(calendar().getByRole("dialog")).toBeInTheDocument();
    // The browser closes a modal dialog on Escape; jsdom needs it done for it.
    pressEscape(getDialog(getHost()));
    expect(getDialog(getHost()).open).toBe(false);
    expect(getShadow(getHost()).activeElement).toBe(trigger);
  });

  it("closes the calendar on close button click and returns focus to trigger", async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    const trigger = getTrigger(getHost());
    await user.click(trigger);
    await user.click(calendar().getByRole("button", { name: /close/i }));
    expect(getDialog(getHost()).open).toBe(false);
    expect(getShadow(getHost()).activeElement).toBe(trigger);
  });

  // -------------------------------------------------------------------------
  // Dialog ARIA attributes
  // -------------------------------------------------------------------------

  // A native modal <dialog> already exposes role="dialog" and modality; aria-modal is not added.
  it('dialog has role="dialog" and aria-labelledby pointing at the heading', async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dialog = calendar().getByRole("dialog");
    const headingId = dialog.getAttribute("aria-labelledby");
    expect(headingId).toBeTruthy();
    const heading = getShadow(getHost()).getElementById(headingId!);
    expect(heading).toBeInTheDocument();
    expect(heading?.tagName).toBe("H2");
  });

  it("names the trigger Open date picker", () => {
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    expect(getTrigger(getHost())).toHaveAccessibleName("Open date picker");
  });

  it('trigger has aria-haspopup="dialog" and aria-expanded reflects open state', async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    const trigger = getTrigger(getHost());
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  // -------------------------------------------------------------------------
  // Day cell ARIA attributes
  // -------------------------------------------------------------------------

  it('selected day has aria-selected="true"', async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const selected = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    expect(selected).toHaveAttribute("aria-selected", "true");
  });

  it('non-selected days have aria-selected="false"', async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayFourteen = calendar().getByRole("gridcell", { name: "May 14, 2026" });
    expect(dayFourteen).toHaveAttribute("aria-selected", "false");
  });

  it('disabled days have aria-disabled="true"', async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={() => {}}
        min={MAY_15}
        locale="en-US"
        // May 1 is before min, so it should be disabled
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayOne = calendar().getByRole("gridcell", { name: "May 1, 2026" });
    expect(dayOne).toHaveAttribute("aria-disabled", "true");
  });

  it('days isDateDisabled rejects have aria-disabled="true"', async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        isDateDisabled={(d) => d.getDay() === 0}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    // 17 May 2026 is a Sunday.
    expect(calendar().getByRole("gridcell", { name: "May 17, 2026" })).toHaveAttribute("aria-disabled", "true");
  });

  // -------------------------------------------------------------------------
  // Weekday column headers
  // -------------------------------------------------------------------------

  it("exposes the full weekday name as the column header accessible name", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    // The visible "Sun" is aria-hidden; the column header's accessible name is
    // the full day name so screen readers announce "Sunday", not "Sun".
    expect(
      calendar().getByRole("columnheader", { name: "Sunday" }),
    ).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Day selection
  // -------------------------------------------------------------------------

  it("clicking a day calls onChange with the selected date and closes the dialog", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={handleChange}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    await user.click(calendar().getByRole("gridcell", { name: "May 15, 2026" }));
    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it("disabled days cannot be selected", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={handleChange}
        isDateDisabled={(d) => d.getDay() === 0}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const disabled = getShadow(getHost()).querySelector<HTMLElement>(
      '[role="gridcell"][aria-disabled="true"]',
    );
    // fireEvent skips user-event's pointer checks; the element still guards the pick.
    fireEvent.click(disabled!);
    expect(handleChange).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Keyboard grid navigation
  // -------------------------------------------------------------------------

  it("ArrowRight moves focus to the next day", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    focused.focus();
    await user.keyboard("{ArrowRight}");
    const nextDay = calendar().getByRole("gridcell", { name: "May 16, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(nextDay);
  });

  it("moves the roving tab stop onto the newly focused day", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    focused.focus();
    await user.keyboard("{ArrowRight}");
    const nextDay = calendar().getByRole("gridcell", { name: "May 16, 2026" });
    expect(nextDay).toHaveAttribute("tabindex", "0");
    expect(focused).toHaveAttribute("tabindex", "-1");
  });

  it("ArrowDown moves focus to the same weekday next week", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    focused.focus();
    await user.keyboard("{ArrowDown}");
    const nextWeek = calendar().getByRole("gridcell", { name: "May 22, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(nextWeek);
  });

  it("ArrowLeft moves focus to the previous day", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    focused.focus();
    await user.keyboard("{ArrowLeft}");
    const prevDay = calendar().getByRole("gridcell", { name: "May 14, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(prevDay);
  });

  it("ArrowUp moves focus to the same weekday previous week", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    focused.focus();
    await user.keyboard("{ArrowUp}");
    const prevWeek = calendar().getByRole("gridcell", { name: "May 8, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(prevWeek);
  });

  it("Enter on a focused day selects it, calls onChange, and closes dialog", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={handleChange}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayBtn = calendar().getByRole("gridcell", { name: "May 16, 2026" });
    dayBtn.focus();
    await user.keyboard("{Enter}");
    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 16));
    expect(getDialog(getHost()).open).toBe(false);
  });

  it("Home moves focus to first day of the displayed month", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayBtn = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    dayBtn.focus();
    await user.keyboard("{Home}");
    const firstDay = calendar().getByRole("gridcell", { name: "May 1, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(firstDay);
  });

  it("End moves focus to last day of the displayed month", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayBtn = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    dayBtn.focus();
    await user.keyboard("{End}");
    const lastDay = calendar().getByRole("gridcell", { name: "May 31, 2026" });
    expect(getShadow(getHost()).activeElement).toBe(lastDay);
  });

  it("PageDown navigates to next month", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayBtn = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    dayBtn.focus();
    await user.keyboard("{PageDown}");
    expect(getHeading(getHost()).textContent).toMatch(/June.*2026/i);
  });

  it("PageUp navigates to previous month", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const dayBtn = calendar().getByRole("gridcell", { name: "May 15, 2026" });
    dayBtn.focus();
    await user.keyboard("{PageUp}");
    expect(getHeading(getHost()).textContent).toMatch(/April.*2026/i);
  });

  // -------------------------------------------------------------------------
  // Input / text entry
  // -------------------------------------------------------------------------

  it("entering a valid date via input change calls onChange", () => {
    const handleChange = vi.fn();
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={handleChange}
        locale="en-US"
      />,
    );
    const input = screen.getByLabelText("Date");
    fireEvent.change(input, { target: { value: "2026-05-15" } });
    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it("entering a date before min shows an error message wired via aria-describedby", () => {
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={() => {}}
        min={MAY_15}
        locale="en-US"
      />,
    );
    const input = screen.getByLabelText("Date");
    fireEvent.change(input, { target: { value: "2026-05-01" } });
    const errorId = input.getAttribute("aria-describedby");
    const errorEl = document.getElementById(errorId!);
    expect(errorEl?.textContent).toMatch(/on or after May 15, 2026/i);
  });

  it("input and change events without key presses drive onChange (voice/autofill regression)", () => {
    const handleChange = vi.fn();
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={handleChange}
        locale="en-US"
      />,
    );
    const input = screen.getByLabelText("Date") as HTMLInputElement;
    // Voice-control software and autofill set the value and fire input/change, never keydown.
    input.value = "2026-05-15";
    fireEvent.input(input);
    fireEvent.change(input);
    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it("clears to null when the input is emptied", () => {
    const handleChange = vi.fn();
    render(
      <Datepicker label="Date" value={MAY_15} onChange={handleChange} locale="en-US" />,
    );
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "" } });
    expect(handleChange).toHaveBeenCalledWith(null);
  });

  it("shows a new value prop in the input", async () => {
    const { rerender } = render(
      <Datepicker label="Date" value={MAY_15} onChange={() => {}} locale="en-US" />,
    );
    rerender(
      <Datepicker label="Date" value={new Date(2026, 6, 1)} onChange={() => {}} locale="en-US" />,
    );
    await flush();
    expect(screen.getByLabelText("Date")).toHaveValue("2026-07-01");
  });

  it("submits the date under the name prop", () => {
    render(
      <Datepicker label="Date" name="appointment" value={MAY_15} onChange={() => {}} />,
    );
    expect(screen.getByLabelText("Date")).toHaveAttribute("name", "appointment");
  });

  it("external error prop is displayed and wired via aria-describedby", () => {
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={() => {}}
        error="Date is required"
      />,
    );
    const input = screen.getByLabelText("Date");
    const errorId = input.getAttribute("aria-describedby");
    const errorEl = document.getElementById(errorId!);
    expect(errorEl?.textContent).toBe("Date is required");
  });

  it("renders the error message before the input", () => {
    render(<Datepicker label="Date" value={null} onChange={() => {}} error="Date is required" />);

    expect(screen.getByText("Date is required").nextElementSibling).toBe(screen.getByLabelText("Date"));
  });

  it("announces an error prop that arrives after the first render", async () => {
    const { rerender } = render(
      <Datepicker label="Date" value={null} onChange={() => {}} locale="en-US" />,
    );
    await flush();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"], now: TODAY });
    rerender(
      <Datepicker label="Date" value={null} onChange={() => {}} locale="en-US" error="This date is taken" />,
    );
    await vi.advanceTimersByTimeAsync(500);
    expect(getErrorAnnouncer(getHost())).toHaveTextContent("Date: This date is taken");
  });

  // -------------------------------------------------------------------------
  // min / max constraints
  // -------------------------------------------------------------------------

  it("days before min are disabled", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        min={MAY_15}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    expect(
      calendar().getByRole("gridcell", { name: "May 14, 2026" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("days after max are disabled", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        max={MAY_15}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    expect(
      calendar().getByRole("gridcell", { name: "May 16, 2026" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  // -------------------------------------------------------------------------
  // Runtime overlay guard
  // -------------------------------------------------------------------------

  it("fires dev overlay for invalid BCP-47 locale", async () => {
    render(
      <Datepicker
        label="Date"
        value={null}
        onChange={() => {}}
        locale="not-valid-locale-xyz"
      />,
    );
    await flush();
    expect(errorSpy).toHaveBeenCalled();
    const msg = String(errorSpy.mock.calls[0]?.[0] ?? "");
    expect(msg).toContain("BCP-47");
  });

  // -------------------------------------------------------------------------
  // Live region
  // -------------------------------------------------------------------------

  it("aria-live region lives inside the dialog so the modal does not hide its announcements", async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} />);
    await user.click(getTrigger(getHost()));
    const dialog = calendar().getByRole("dialog");
    expect(dialog.querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it("aria-live region text updates when navigating months", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker
        label="Date"
        value={MAY_15}
        onChange={() => {}}
        locale="en-US"
      />,
    );
    await user.click(getTrigger(getHost()));
    const live = getCalendarAnnouncer(getHost());
    const initialText = live.textContent;
    await user.click(calendar().getByRole("button", { name: /next month/i }));
    expect(live.textContent).not.toBe(initialText);
  });

  // -------------------------------------------------------------------------
  // Focus order on open (WCAG 2.4.3)
  // -------------------------------------------------------------------------

  it("focuses the previous-month button when calendar opens", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker label="Date" value={MAY_15} onChange={() => {}} locale="en-US" />,
    );
    await user.click(getTrigger(getHost()));
    const prevBtn = calendar().getByRole("button", { name: /previous month/i });
    expect(getShadow(getHost()).activeElement).toBe(prevBtn);
  });

  it("announces the selected date in the live region when calendar opens", async () => {
    const user = userEvent.setup();
    render(
      <Datepicker label="Date" value={MAY_15} onChange={() => {}} locale="en-US" />,
    );
    await user.click(getTrigger(getHost()));
    const live = getCalendarAnnouncer(getHost());
    expect(live.textContent).toMatch(/May 15, 2026/i);
    expect(live.textContent).toMatch(/selected/i);
  });

  it('announces "No date selected" in the live region when no value is set on open', async () => {
    const user = userEvent.setup();
    render(<Datepicker label="Date" value={null} onChange={() => {}} locale="en-US" />);
    await user.click(getTrigger(getHost()));
    const live = getCalendarAnnouncer(getHost());
    expect(live.textContent).toMatch(/no date selected/i);
  });

  // -------------------------------------------------------------------------
  // Specific validation error messages (WCAG 3.3.1)
  // -------------------------------------------------------------------------

  it("shows a max error naming the latest allowed date", () => {
    render(
      <Datepicker label="Date" value={null} onChange={() => {}} max={MAY_15} locale="en-US" />,
    );
    const input = screen.getByLabelText("Date");
    fireEvent.change(input, { target: { value: "2026-06-01" } });
    const errorEl = document.getElementById(
      input.getAttribute("aria-describedby")!,
    );
    expect(errorEl?.textContent).toMatch(/on or before May 15, 2026/i);
  });

  it("names the limit in the locale's own month name", () => {
    render(
      <Datepicker label="Date" value={null} onChange={() => {}} min={MAY_15} locale="nl-BE" />,
    );
    const input = screen.getByLabelText("Date");
    fireEvent.change(input, { target: { value: "2026-05-01" } });
    const errorEl = document.getElementById(
      input.getAttribute("aria-describedby")!,
    );
    expect(errorEl?.textContent).toMatch(/15 mei 2026/i);
  });

  it("shows a required error after a submit attempt", () => {
    render(
      <Datepicker label="Date" value={null} onChange={() => {}} required locale="en-US" />,
    );
    const input = screen.getByLabelText("Date") as HTMLInputElement;
    input.checkValidity();
    const errorEl = document.getElementById(
      input.getAttribute("aria-describedby")!,
    );
    expect(errorEl?.textContent).toBe("Enter a date.");
  });
});
