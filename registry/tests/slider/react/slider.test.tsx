import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Slider } from "../../../components/slider/react/slider";
import { flush, hydrate } from "../../helpers";

import type { ReactElement } from "react";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getThumb(name?: string): HTMLInputElement {
  if (name) return screen.getByRole("slider", { name }) as HTMLInputElement;
  return screen.getAllByRole("slider")[0] as HTMLInputElement;
}

function getThumbs(): HTMLInputElement[] {
  return screen.getAllByRole("slider") as HTMLInputElement[];
}

function getHost(container: HTMLElement): HTMLElement {
  return container.querySelector("artui-slider") as HTMLElement;
}

function getPart(container: HTMLElement, name: string): HTMLElement {
  return getHost(container).shadowRoot?.querySelector(`[part~="${name}"]`) as HTMLElement;
}

/** What the browser does when the user moves a thumb by keyboard or pointer. */
function moveThumb(thumb: HTMLInputElement, value: string): void {
  fireEvent.input(thumb, { target: { value } });
}

function pressTrack(container: HTMLElement, clientX: number): void {
  const rail = getPart(container, "rail");
  vi.spyOn(rail, "getBoundingClientRect").mockReturnValue(
    { left: 0, right: 100, top: 0, bottom: 6, width: 100, height: 6 } as DOMRect,
  );
  fireEvent.pointerDown(rail, { clientX, button: 0 });
}

const RANGE_THUMBS = [{ "aria-label": "Min" }, { "aria-label": "Max" }] as const;

function StatefulSingle(): ReactElement {
  const [value, setValue] = useState(30);
  return <Slider min={0} max={100} value={value} onValueChange={setValue} aria-label="Vol" />;
}

function StatefulRange(): ReactElement {
  const [value, setValue] = useState<readonly [number, number]>([20, 80]);
  return <Slider min={0} max={100} value={value} onValueChange={setValue} aria-label="Range" thumbs={RANGE_THUMBS} />;
}

describe("Slider", () => {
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
  // Rendering & ARIA: single-thumb
  // -------------------------------------------------------------------------

  describe("single-thumb rendering", () => {
    it("renders a single slider", () => {
      render(<Slider min={0} max={100} defaultValue={50} aria-label="Volume" />);
      expect(getThumbs()).toHaveLength(1);
    });

    it("renders the thumb as a native range input", () => {
      render(<Slider min={0} max={100} defaultValue={50} aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("type", "range");
    });

    it("sets min on the thumb", () => {
      render(<Slider min={10} max={90} defaultValue={50} aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("min", "10");
    });

    it("sets max on the thumb", () => {
      render(<Slider min={10} max={90} defaultValue={50} aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("max", "90");
    });

    it("sets the value from defaultValue", () => {
      render(<Slider min={0} max={100} defaultValue={42} aria-label="Volume" />);
      expect(getThumb()).toHaveValue("42");
    });

    it("starts at min without a defaultValue", () => {
      render(<Slider min={10} max={100} aria-label="Volume" />);
      expect(getThumb()).toHaveValue("10");
    });

    it("defaults step to a hundredth of the range", () => {
      render(<Slider min={0} max={1000} aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("step", "10");
    });

    it("sets aria-orientation to horizontal by default", () => {
      render(<Slider min={0} max={100} aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("aria-orientation", "horizontal");
    });

    it("sets aria-orientation to vertical when specified", () => {
      render(<Slider min={0} max={100} orientation="vertical" aria-label="Volume" />);
      expect(getThumb()).toHaveAttribute("aria-orientation", "vertical");
    });

    it("sets aria-label from the prop", () => {
      render(<Slider min={0} max={100} aria-label="Brightness" />);
      expect(getThumb("Brightness")).toBeInTheDocument();
    });

    it("sets accessible name from aria-labelledby", () => {
      render(
        <div>
          <span id="lbl">Speed</span>
          <Slider min={0} max={100} aria-labelledby="lbl" />
        </div>,
      );
      expect(getThumb("Speed")).toBeInTheDocument();
    });

    it("does not set aria-valuetext when formatValue is absent", () => {
      render(<Slider min={0} max={100} defaultValue={50} aria-label="Volume" />);
      expect(getThumb()).not.toHaveAttribute("aria-valuetext");
    });

    it("wires aria-valuetext from formatValue", () => {
      render(
        <Slider
          min={0}
          max={1000}
          step={10}
          defaultValue={250}
          aria-label="Price"
          formatValue={(v) => `€${v}`}
        />,
      );
      expect(getThumb()).toHaveAttribute("aria-valuetext", "€250");
    });

    it("keeps aria-valuetext current after the user moves the thumb", () => {
      render(
        <Slider
          min={0}
          max={1000}
          step={10}
          defaultValue={250}
          aria-label="Price"
          formatValue={(v) => `€${v}`}
        />,
      );
      moveThumb(getThumb(), "260");
      expect(getThumb()).toHaveAttribute("aria-valuetext", "€260");
    });

    it("disables the thumb when disabled", () => {
      render(<Slider min={0} max={100} disabled aria-label="Volume" />);
      expect(getThumb()).toBeDisabled();
    });

    it("leaves the thumb enabled when not disabled", () => {
      render(<Slider min={0} max={100} aria-label="Volume" />);
      expect(getThumb()).toBeEnabled();
    });

    it("renders the thumb inside an artui-slider element", () => {
      const { container } = render(<Slider min={0} max={100} aria-label="Volume" />);
      expect(container.firstElementChild?.localName).toBe("artui-slider");
    });

    it("appends className to the host", () => {
      const { container } = render(
        <Slider min={0} max={100} aria-label="Volume" className="custom" />,
      );
      expect(getHost(container)).toHaveClass("custom");
    });

    it("sets orientation=horizontal on the host", () => {
      const { container } = render(<Slider min={0} max={100} aria-label="Volume" />);
      expect(getHost(container)).toHaveAttribute("orientation", "horizontal");
    });

    it("sets orientation=vertical on the host when vertical", () => {
      const { container } = render(
        <Slider min={0} max={100} orientation="vertical" aria-label="Volume" />,
      );
      expect(getHost(container)).toHaveAttribute("orientation", "vertical");
    });
  });

  // -------------------------------------------------------------------------
  // Rendering & ARIA: range slider
  // -------------------------------------------------------------------------

  describe("range slider rendering", () => {
    it("renders two sliders", () => {
      render(<Slider min={0} max={100} aria-label="Price range" thumbs={RANGE_THUMBS} />);
      expect(getThumbs()).toHaveLength(2);
    });

    it("wraps in role=group", () => {
      render(<Slider min={0} max={100} aria-label="Price range" thumbs={RANGE_THUMBS} />);
      expect(screen.getByRole("group")).toBeInTheDocument();
    });

    it("sets aria-label on the group", () => {
      render(<Slider min={0} max={100} aria-label="Price range" thumbs={RANGE_THUMBS} />);
      expect(screen.getByRole("group", { name: "Price range" })).toBeInTheDocument();
    });

    it("names the first thumb", () => {
      render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          thumbs={[{ "aria-label": "Minimum price" }, { "aria-label": "Maximum price" }]}
        />,
      );
      expect(getThumb("Minimum price")).toBeInTheDocument();
    });

    it("names the second thumb", () => {
      render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          thumbs={[{ "aria-label": "Minimum price" }, { "aria-label": "Maximum price" }]}
        />,
      );
      expect(getThumb("Maximum price")).toBeInTheDocument();
    });

    it("names a thumb from its children", () => {
      render(
        <Slider
          min={0}
          max={100}
          aria-label="Date range"
          thumbs={[{ children: "Start date" }, { children: "End date" }]}
        />,
      );
      expect(getThumb("Start date")).toBeInTheDocument();
    });

    it("starts at [min, max] without a defaultValue", () => {
      render(<Slider min={0} max={100} aria-label="Range" thumbs={RANGE_THUMBS} />);
      expect(getThumb("Max")).toHaveValue("100");
    });

    it("sets the first thumb value from defaultValue", () => {
      render(
        <Slider min={0} max={100} defaultValue={[20, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      expect(getThumb("Min")).toHaveValue("20");
    });

    it("sets the second thumb value from defaultValue", () => {
      render(
        <Slider min={0} max={100} defaultValue={[20, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      expect(getThumb("Max")).toHaveValue("80");
    });

    it("leaves the thumbs to the native min and max", () => {
      render(
        <Slider min={0} max={100} defaultValue={[20, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      expect(getThumb("Min")).not.toHaveAttribute("aria-valuemax");
    });

    it("wires aria-valuetext on the first thumb from thumb-level formatValue", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[10, 90]}
          aria-label="Range"
          thumbs={[
            { "aria-label": "Min", formatValue: (v) => `$${v}` },
            { "aria-label": "Max", formatValue: (v) => `$${v}` },
          ]}
        />,
      );
      expect(getThumb("Min")).toHaveAttribute("aria-valuetext", "$10");
    });

    it("wires aria-valuetext on the second thumb from thumb-level formatValue", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[10, 90]}
          aria-label="Range"
          thumbs={[
            { "aria-label": "Min", formatValue: (v) => `$${v}` },
            { "aria-label": "Max", formatValue: (v) => `$${v}` },
          ]}
        />,
      );
      expect(getThumb("Max")).toHaveAttribute("aria-valuetext", "$90");
    });

    it("wires aria-valuetext on the first thumb from root formatValue", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[10, 90]}
          aria-label="Range"
          formatValue={(v) => `${v}%`}
          thumbs={RANGE_THUMBS}
        />,
      );
      expect(getThumb("Min")).toHaveAttribute("aria-valuetext", "10%");
    });

    it("wires aria-valuetext on the second thumb from root formatValue", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[10, 90]}
          aria-label="Range"
          formatValue={(v) => `${v}%`}
          thumbs={RANGE_THUMBS}
        />,
      );
      expect(getThumb("Max")).toHaveAttribute("aria-valuetext", "90%");
    });

    it("renders the first thumb first in the DOM", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[20, 80]}
          aria-label="Range"
          thumbs={[{ "aria-label": "First" }, { "aria-label": "Second" }]}
        />,
      );
      expect(getThumbs()[0]).toHaveAttribute("aria-label", "First");
    });

    it("renders the second thumb second in the DOM", () => {
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[20, 80]}
          aria-label="Range"
          thumbs={[{ "aria-label": "First" }, { "aria-label": "Second" }]}
        />,
      );
      expect(getThumbs()[1]).toHaveAttribute("aria-label", "Second");
    });
  });

  // -------------------------------------------------------------------------
  // Keyboard. Arrow keys, Home and End are the browser's own range input
  // behaviour (jsdom has none); PageUp/PageDown with largeStep is the element's.
  // -------------------------------------------------------------------------

  describe("single-thumb keyboard", () => {
    it("renders step so the arrow keys move by it", () => {
      render(<Slider min={0} max={100} step={5} defaultValue={50} aria-label="Vol" />);
      expect(getThumb()).toHaveAttribute("step", "5");
    });

    it("PageUp increases value by largeStep", () => {
      render(
        <Slider min={0} max={100} step={1} largeStep={20} defaultValue={50} aria-label="Vol" />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageUp" });
      expect(getThumb()).toHaveValue("70");
    });

    it("PageDown decreases value by largeStep", () => {
      render(
        <Slider min={0} max={100} step={1} largeStep={20} defaultValue={50} aria-label="Vol" />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageDown" });
      expect(getThumb()).toHaveValue("30");
    });

    it("PageUp does not exceed max", () => {
      render(
        <Slider min={0} max={100} step={10} largeStep={20} defaultValue={100} aria-label="Vol" />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageUp" });
      expect(getThumb()).toHaveValue("100");
    });

    it("PageDown does not go below min", () => {
      render(
        <Slider min={0} max={100} step={10} largeStep={20} defaultValue={0} aria-label="Vol" />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageDown" });
      expect(getThumb()).toHaveValue("0");
    });

    it("does not respond to keys when disabled", () => {
      render(
        <Slider min={0} max={100} largeStep={20} defaultValue={50} disabled aria-label="Vol" />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageUp" });
      expect(getThumb()).toHaveValue("50");
    });

    it("calls onValueChange with the value the user moved to", () => {
      const handler = vi.fn();
      render(
        <Slider min={0} max={100} step={5} defaultValue={50} aria-label="Vol" onValueChange={handler} />,
      );
      moveThumb(getThumb(), "55");
      expect(handler).toHaveBeenCalledWith(55);
    });

    it("calls onValueChange after PageUp", () => {
      const handler = vi.fn();
      render(
        <Slider
          min={0}
          max={100}
          largeStep={20}
          defaultValue={50}
          aria-label="Vol"
          onValueChange={handler}
        />,
      );
      fireEvent.keyDown(getThumb(), { key: "PageUp" });
      expect(handler).toHaveBeenCalledWith(70);
    });
  });

  describe("range slider keyboard", () => {
    it("calls onValueChange with tuple when the lower thumb moves", () => {
      const handler = vi.fn();
      render(
        <Slider
          min={0}
          max={100}
          step={5}
          defaultValue={[20, 80]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      moveThumb(getThumb("Min"), "25");
      expect(handler).toHaveBeenCalledWith([25, 80]);
    });

    it("calls onValueChange with tuple when the upper thumb moves", () => {
      const handler = vi.fn();
      render(
        <Slider
          min={0}
          max={100}
          step={5}
          defaultValue={[20, 80]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      moveThumb(getThumb("Max"), "75");
      expect(handler).toHaveBeenCalledWith([20, 75]);
    });
  });

  // -------------------------------------------------------------------------
  // Thumbs never cross: a thumb stops at the other one
  // -------------------------------------------------------------------------

  describe("thumbs meeting", () => {
    it("stops the lower thumb at the upper thumb", () => {
      render(
        <Slider min={0} max={100} defaultValue={[20, 50]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Min"), "60");
      expect(getThumb("Min")).toHaveValue("50");
    });

    it("stops the upper thumb at the lower thumb", () => {
      render(
        <Slider min={0} max={100} defaultValue={[50, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Max"), "40");
      expect(getThumb("Max")).toHaveValue("50");
    });

    it("keeps a lower thumb at equal values from passing the upper one", () => {
      render(
        <Slider min={0} max={100} defaultValue={[50, 50]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Min"), "51");
      expect(getThumb("Min")).toHaveValue("50");
    });

    it("stops PageUp on the lower thumb at the upper thumb", () => {
      render(
        <Slider
          min={0}
          max={100}
          step={1}
          largeStep={10}
          defaultValue={[10, 15]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
        />,
      );
      fireEvent.keyDown(getThumb("Min"), { key: "PageUp" });
      expect(getThumb("Min")).toHaveValue("15");
    });

    it("stops the upper thumb moved to the minimum at the lower thumb", () => {
      render(
        <Slider min={0} max={100} defaultValue={[30, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Max"), "0");
      expect(getThumb("Max")).toHaveValue("30");
    });

    it("stops the lower thumb moved to the maximum at the upper thumb", () => {
      render(
        <Slider min={0} max={100} defaultValue={[20, 70]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Min"), "100");
      expect(getThumb("Min")).toHaveValue("70");
    });

    it("leaves the upper thumb alone when the lower thumb does not reach it", () => {
      render(
        <Slider min={0} max={100} defaultValue={[10, 80]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      moveThumb(getThumb("Min"), "15");
      expect(getThumb("Max")).toHaveValue("80");
    });

    it("calls onValueChange with both thumbs in order after a hand-over", () => {
      const handler = vi.fn();
      render(
        <Slider
          min={0}
          max={100}
          defaultValue={[40, 50]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      moveThumb(getThumb("Min"), "60");
      expect(handler).toHaveBeenLastCalledWith([50, 60]);
    });
  });

  // -------------------------------------------------------------------------
  // Controlled vs uncontrolled
  // -------------------------------------------------------------------------

  describe("controlled single-thumb", () => {
    it("reflects controlled value on the thumb", () => {
      render(<Slider min={0} max={100} value={30} aria-label="Vol" onValueChange={() => {}} />);
      expect(getThumb()).toHaveValue("30");
    });

    it("keeps the controlled value while the parent does not update it", () => {
      render(<Slider min={0} max={100} value={30} step={5} aria-label="Vol" onValueChange={() => {}} />);
      moveThumb(getThumb(), "35");
      expect(getThumb()).toHaveValue("30");
    });

    it("calls onValueChange with the new value in controlled mode", () => {
      const handler = vi.fn();
      render(<Slider min={0} max={100} value={30} step={5} aria-label="Vol" onValueChange={handler} />);
      moveThumb(getThumb(), "35");
      expect(handler).toHaveBeenCalledWith(35);
    });

    it("follows the new value once the parent rerenders", async () => {
      const { rerender } = render(
        <Slider min={0} max={100} value={30} step={5} aria-label="Vol" onValueChange={() => {}} />,
      );
      moveThumb(getThumb(), "35");
      rerender(<Slider min={0} max={100} value={35} step={5} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(getThumb()).toHaveValue("35");
    });
  });

  describe("controlled by a parent's state", () => {
    it("keeps the new single value the parent stores", () => {
      render(<StatefulSingle />);
      moveThumb(getThumb(), "35");
      expect(getThumb()).toHaveValue("35");
    });

    it("keeps the new range value the parent stores", () => {
      render(<StatefulRange />);
      moveThumb(getThumb("Max"), "70");
      expect(getThumb("Max")).toHaveValue("70");
    });
  });

  describe("uncontrolled single-thumb", () => {
    it("initializes from defaultValue", () => {
      render(<Slider min={0} max={100} defaultValue={42} aria-label="Vol" />);
      expect(getThumb()).toHaveValue("42");
    });

    it("keeps the value the user moved to without external state", () => {
      render(<Slider min={0} max={100} step={10} defaultValue={50} aria-label="Vol" />);
      moveThumb(getThumb(), "60");
      expect(getThumb()).toHaveValue("60");
    });
  });

  describe("controlled range", () => {
    it("reflects the controlled lower value", () => {
      render(
        <Slider min={0} max={100} value={[15, 85]} aria-label="Range" thumbs={RANGE_THUMBS} onValueChange={() => {}} />,
      );
      expect(getThumb("Min")).toHaveValue("15");
    });

    it("reflects the controlled upper value", () => {
      render(
        <Slider min={0} max={100} value={[15, 85]} aria-label="Range" thumbs={RANGE_THUMBS} onValueChange={() => {}} />,
      );
      expect(getThumb("Max")).toHaveValue("85");
    });

    it("calls onValueChange with new tuple in controlled mode", () => {
      const handler = vi.fn();
      render(
        <Slider
          min={0}
          max={100}
          step={5}
          value={[20, 80]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      moveThumb(getThumb("Min"), "25");
      expect(handler).toHaveBeenCalledWith([25, 80]);
    });

    it("keeps the controlled tuple while the parent does not update it", () => {
      render(
        <Slider min={0} max={100} step={5} value={[20, 80]} aria-label="Range" thumbs={RANGE_THUMBS} onValueChange={() => {}} />,
      );
      moveThumb(getThumb("Min"), "25");
      expect(getThumb("Min")).toHaveValue("20");
    });
  });

  // -------------------------------------------------------------------------
  // Pointer: a single thumb's track is the native input's own; a press on the
  // bare track of a range moves the nearest thumb.
  // -------------------------------------------------------------------------

  describe("pointer interactions", () => {
    it("pressing the range track calls onValueChange for the nearest thumb", async () => {
      const handler = vi.fn();
      const { container } = render(
        <Slider
          min={0}
          max={100}
          defaultValue={[20, 60]}
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      await flush();
      pressTrack(container, 70);
      expect(handler).toHaveBeenCalledWith([20, 70]);
    });

    it("does not respond to a track press when disabled", async () => {
      const handler = vi.fn();
      const { container } = render(
        <Slider
          min={0}
          max={100}
          defaultValue={[20, 60]}
          disabled
          aria-label="Range"
          thumbs={RANGE_THUMBS}
          onValueChange={handler}
        />,
      );
      await flush();
      pressTrack(container, 70);
      expect(handler).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // Dev guards: the element marks the host with data-artui-error and logs
  // `[artui] <artui-slider> [WCAG x]: message` once.
  // -------------------------------------------------------------------------

  describe("invalid step guard", () => {
    it("marks the host when step=0", async () => {
      const { container } = render(<Slider min={0} max={100} step={0} defaultValue={50} aria-label="Vol" />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the invalid step when step=0", async () => {
      render(<Slider min={0} max={100} step={0} defaultValue={50} aria-label="Vol" />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 2.1.1]: step="0" is invalid. Use a number above 0 and at most max - min (100), or "any".',
      );
    });

    it("marks the host when step exceeds range", async () => {
      const { container } = render(<Slider min={0} max={100} step={200} defaultValue={50} aria-label="Vol" />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("does not mark the host when step is valid", async () => {
      const { container } = render(<Slider min={0} max={100} step={5} aria-label="Vol" />);
      await flush();
      expect(getHost(container)).not.toHaveAttribute("data-artui-error");
    });
  });

  describe("value out of range guard", () => {
    it("marks the host when value > max", async () => {
      const { container } = render(<Slider min={0} max={100} value={150} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the out-of-range value when value > max", async () => {
      render(<Slider min={0} max={100} value={150} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 4.1.2]: The value 150 is outside min 0 and max 100. Use a value in that range.",
      );
    });

    it("marks the host when value < min", async () => {
      const { container } = render(<Slider min={10} max={100} value={5} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("marks the host when defaultValue > max", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={120} aria-label="Vol" />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the out-of-range value when defaultValue > max", async () => {
      render(<Slider min={0} max={100} defaultValue={120} aria-label="Vol" />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 4.1.2]: The value 120 is outside min 0 and max 100. Use a value in that range.",
      );
    });

    it("marks the host when defaultValue < min", async () => {
      const { container } = render(<Slider min={10} max={100} defaultValue={5} aria-label="Vol" />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("does not mark the host when value is in range", async () => {
      const { container } = render(<Slider min={0} max={100} value={50} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(getHost(container)).not.toHaveAttribute("data-artui-error");
    });

    it("clamps out-of-range value silently in the rendered thumb", async () => {
      render(<Slider min={0} max={100} value={150} aria-label="Vol" onValueChange={() => {}} />);
      await flush();
      expect(getThumb()).toHaveValue("100");
    });

    it("announces the clamped value of an out-of-range value", () => {
      render(
        <Slider min={0} max={100} value={150} aria-label="Vol" formatValue={(v) => `€${v}`} onValueChange={() => {}} />,
      );
      expect(getThumb()).toHaveAttribute("aria-valuetext", "€100");
    });

    it("announces the value snapped to the step", () => {
      render(<Slider min={0} max={100} step={5} defaultValue={52} aria-label="Vol" formatValue={(v) => `€${v}`} />);
      expect(getThumb()).toHaveAttribute("aria-valuetext", "€50");
    });

    it("marks the host when range value[0] < min", async () => {
      const { container } = render(
        <Slider min={10} max={100} value={[5, 80]} aria-label="Range" thumbs={RANGE_THUMBS} onValueChange={() => {}} />,
      );
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the out-of-range value when range value[0] < min", async () => {
      render(
        <Slider min={10} max={100} value={[5, 80]} aria-label="Range" thumbs={RANGE_THUMBS} onValueChange={() => {}} />,
      );
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 4.1.2]: The value 5 is outside min 10 and max 100. Use a value in that range.",
      );
    });

    it("marks the host when range defaultValue[1] > max", async () => {
      const { container } = render(
        <Slider min={0} max={100} defaultValue={[20, 120]} aria-label="Range" thumbs={RANGE_THUMBS} />,
      );
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the out-of-range value when range defaultValue[1] > max", async () => {
      render(<Slider min={0} max={100} defaultValue={[20, 120]} aria-label="Range" thumbs={RANGE_THUMBS} />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 4.1.2]: The value 120 is outside min 0 and max 100. Use a value in that range.",
      );
    });
  });

  describe("range without group name guard", () => {
    it("marks the host when a range slider has no aria-label or aria-labelledby", async () => {
      const { container } = render(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the missing group name", async () => {
      render(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 1.3.1]: The <artui-slider> that groups the two range inputs has no accessible name. Add aria-label or aria-labelledby.",
      );
    });

    it("logs an aria-labelledby that points to a nonexistent element", async () => {
      render(<Slider min={0} max={100} aria-labelledby="does-not-exist" thumbs={RANGE_THUMBS} />);
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 1.3.1]: The <artui-slider> that groups the two range inputs has aria-labelledby="does-not-exist", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it("does not mark the host when aria-label is set", async () => {
      const { container } = render(<Slider min={0} max={100} aria-label="Range" thumbs={RANGE_THUMBS} />);
      await flush();
      expect(getHost(container)).not.toHaveAttribute("data-artui-error");
    });

    it("does not mark the host when aria-labelledby resolves to an existing element", async () => {
      const { container } = render(
        <div>
          <span id="range-lbl">Price range</span>
          <Slider min={0} max={100} aria-labelledby="range-lbl" thumbs={RANGE_THUMBS} />
        </div>,
      );
      await flush();
      expect(getHost(container)).not.toHaveAttribute("data-artui-error");
    });
  });

  describe("thumb without name guard", () => {
    it("marks the host when a thumb has no accessible name (JS bypass)", async () => {
      const { container } = render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          thumbs={[{} as any, { "aria-label": "Max" }]}
        />,
      );
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the unnamed thumb", async () => {
      render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          thumbs={[{} as any, { "aria-label": "Max" }]}
        />,
      );
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        "[artui] <artui-slider> [WCAG 4.1.2]: The first range input has no accessible name. Add a <label>, aria-label or aria-labelledby.",
      );
    });

    it("does not mark the host when both thumbs have names", async () => {
      const { container } = render(<Slider min={0} max={100} aria-label="Range" thumbs={RANGE_THUMBS} />);
      await flush();
      expect(getHost(container)).not.toHaveAttribute("data-artui-error");
    });
  });

  describe("value count mismatch guard", () => {
    it("marks the host when range value array has wrong length", async () => {
      const { container } = render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          value={[10, 50, 90] as any}
          thumbs={RANGE_THUMBS}
          onValueChange={() => {}}
        />,
      );
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });

    it("logs the wrong count", async () => {
      render(
        <Slider
          min={0}
          max={100}
          aria-label="Range"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          value={[10, 50, 90] as any}
          thumbs={RANGE_THUMBS}
          onValueChange={() => {}}
        />,
      );
      await flush();
      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: value="10 50 90" needs two numbers separated by a space, one per range input.',
      );
    });
  });

  // -------------------------------------------------------------------------
  // showValues: drawn in the element's shadow root
  // -------------------------------------------------------------------------

  describe("showValues", () => {
    it("renders min bound text when showValues is true", async () => {
      const { container } = render(<Slider min={10} max={90} defaultValue={50} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "min-label")).toHaveTextContent("10");
    });

    it("renders max bound text when showValues is true", async () => {
      const { container } = render(<Slider min={10} max={90} defaultValue={50} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "max-label")).toHaveTextContent("90");
    });

    it("renders the current thumb value text when showValues is true (single mode)", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={42} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "value-end")).toHaveTextContent("42");
    });

    it("formats min bound through formatValue when showValues is true", async () => {
      const { container } = render(
        <Slider min={0} max={1000} defaultValue={250} aria-label="Price" showValues formatValue={(v) => `€${v}`} />,
      );
      await flush();
      expect(getPart(container, "min-label")).toHaveTextContent("€0");
    });

    it("formats max bound through formatValue when showValues is true", async () => {
      const { container } = render(
        <Slider min={0} max={1000} defaultValue={250} aria-label="Price" showValues formatValue={(v) => `€${v}`} />,
      );
      await flush();
      expect(getPart(container, "max-label")).toHaveTextContent("€1000");
    });

    it("formats thumb value through formatValue when showValues is true", async () => {
      const { container } = render(
        <Slider min={0} max={1000} defaultValue={250} aria-label="Price" showValues formatValue={(v) => `€${v}`} />,
      );
      await flush();
      expect(getPart(container, "value-end")).toHaveTextContent("€250");
    });

    it("min bound element is aria-hidden", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={50} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "min-label")).toHaveAttribute("aria-hidden", "true");
    });

    it("max bound element is aria-hidden", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={50} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "max-label")).toHaveAttribute("aria-hidden", "true");
    });

    it("thumb value element is aria-hidden", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={50} aria-label="Vol" showValues />);
      await flush();
      expect(getPart(container, "value-end")).toHaveAttribute("aria-hidden", "true");
    });

    it("does not show the min bound when showValues is false", async () => {
      const { container } = render(<Slider min={10} max={90} defaultValue={50} aria-label="Vol" />);
      await flush();
      expect(getPart(container, "min-label")).not.toBeVisible();
    });

    it("does not show the max bound when showValues is false", async () => {
      const { container } = render(<Slider min={10} max={90} defaultValue={50} aria-label="Vol" />);
      await flush();
      expect(getPart(container, "max-label")).not.toBeVisible();
    });

    it("does not show the thumb value when showValues is false", async () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={42} aria-label="Vol" />);
      await flush();
      expect(getPart(container, "value-end")).not.toBeVisible();
    });

    it("thumb value updates when the value changes", async () => {
      const { container } = render(
        <Slider min={0} max={100} step={10} defaultValue={50} aria-label="Vol" showValues />,
      );
      await flush();
      moveThumb(getThumb(), "60");
      expect(getPart(container, "value-end")).toHaveTextContent("60");
    });

    it("formatted thumb value updates when the value changes", async () => {
      const { container } = render(
        <Slider min={0} max={1000} step={10} defaultValue={250} aria-label="Price" showValues formatValue={(v) => `€${v}`} />,
      );
      await flush();
      moveThumb(getThumb(), "260");
      expect(getPart(container, "value-end")).toHaveTextContent("€260");
    });

    it("renders a value for the first thumb in range mode", async () => {
      const { container } = render(
        <Slider min={0} max={100} defaultValue={[20, 80]} aria-label="Range" showValues thumbs={RANGE_THUMBS} />,
      );
      await flush();
      expect(getPart(container, "value-start")).toHaveTextContent("20");
    });

    it("renders a value for the second thumb in range mode", async () => {
      const { container } = render(
        <Slider min={0} max={100} defaultValue={[20, 80]} aria-label="Range" showValues thumbs={RANGE_THUMBS} />,
      );
      await flush();
      expect(getPart(container, "value-end")).toHaveTextContent("80");
    });

    it("adds show-values to the host when showValues is true", () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={50} aria-label="Vol" showValues />);
      expect(getHost(container)).toHaveAttribute("show-values");
    });

    it("does not add show-values when showValues is false", () => {
      const { container } = render(<Slider min={0} max={100} defaultValue={50} aria-label="Vol" />);
      expect(getHost(container)).not.toHaveAttribute("show-values");
    });
  });

  // -------------------------------------------------------------------------
  // Guard dedup: console.error fires once, the mark stays on re-render
  // -------------------------------------------------------------------------

  describe("guard deduplication", () => {
    it("logs the missing group name only once across re-renders", async () => {
      const { rerender } = render(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      rerender(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      const hits = errorSpy.mock.calls.filter((call: unknown[]) => String(call[0]).includes("groups the two range inputs has no accessible name"));
      expect(hits).toHaveLength(1);
    });

    it("keeps the mark on re-render after first log", async () => {
      const { rerender, container } = render(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      rerender(<Slider min={0} max={100} thumbs={RANGE_THUMBS} />);
      await flush();
      expect(getHost(container)).toHaveAttribute("data-artui-error");
    });
  });

  // -------------------------------------------------------------------------
  // Server rendering and hydration
  // -------------------------------------------------------------------------

  describe("server rendering", () => {
    const rangeUi = (
      <Slider
        min={0}
        max={1000}
        step={10}
        defaultValue={[100, 750]}
        aria-label="Price range"
        showValues
        formatValue={(v) => `€${v}`}
        thumbs={[{ "aria-label": "Minimum price" }, { "aria-label": "Maximum price" }]}
      />
    );

    it("renders a working range input into the server HTML", () => {
      const html = renderToString(<Slider min={0} max={100} step={1} defaultValue={40} aria-label="Volume" />);
      expect(html).toContain(
        '<input type="range" min="0" max="100" step="1" aria-orientation="horizontal" aria-label="Volume" value="40"/>',
      );
    });

    it("hydrates server HTML without a recoverable error", async () => {
      const onRecoverableError = vi.fn();
      const { root } = await hydrate(rangeUi, { onRecoverableError });
      act(() => root.unmount());
      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it("hydrates a range without a mismatch warning", async () => {
      const { root } = await hydrate(rangeUi);
      act(() => root.unmount());
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it("hydrates a controlled single thumb without a mismatch warning", async () => {
      const { root } = await hydrate(
        <Slider min={0} max={100} value={40} aria-label="Volume" orientation="vertical" disabled onValueChange={() => {}} />,
      );
      act(() => root.unmount());
      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
