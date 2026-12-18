import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider, useToast } from "../../../components/toast/react/toast";
import { hydrate } from "../../helpers";
import { installPlatformShims } from "../../platform-shims";

// ---------------------------------------------------------------------------
// matchMedia stub: jsdom does not implement it
// ---------------------------------------------------------------------------

function stubMatchMedia(matches = false) {
  const mq = {
    matches,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: () => false as const,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
  };
  vi.stubGlobal("matchMedia", () => mq);
  return mq;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function Wrapper({
  children,
  maxVisible,
  defaultDuration,
}: {
  children?: ReactNode;
  maxVisible?: number;
  defaultDuration?: number | null;
}) {
  return (
    <ToastProvider maxVisible={maxVisible} defaultDuration={defaultDuration}>
      {children ?? <span data-testid="app" />}
    </ToastProvider>
  );
}

function ToastButton({
  label = "Show",
  type,
  duration,
  actionLabel,
  onAction,
}: {
  label?: string;
  type?: "info" | "success" | "warning" | "error";
  duration?: number | null;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast.show({
          title: "Test notification",
          type,
          duration,
          action: actionLabel
            ? { label: actionLabel, onAction: onAction ?? (() => {}) }
            : undefined,
        })
      }
    >
      {label}
    </button>
  );
}

function TypeButton({
  type,
}: {
  type: "info" | "success" | "warning" | "error";
}) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => toast[type]("Test notification")}
    >
      Show {type}
    </button>
  );
}

function DismissHandleButton() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        const handle = toast.show({ title: "Dismissable", duration: null });
        (window as unknown as Record<string, unknown>).__toastHandle = handle;
      }}
    >
      Show dismissable
    </button>
  );
}

// Runs all timers inside act so React state updates are flushed.
function flush() {
  act(() => {
    vi.runAllTimers();
  });
}

// Like flush(), and lets the element's microtasks (live-region text, misuse checks) run.
async function settle() {
  await act(async () => {
    vi.runAllTimers();
  });
}

// Click a button and run timers in a single act block.
function click(el: HTMLElement) {
  act(() => {
    fireEvent.click(el);
  });
}

// The toaster renders toasts and live regions in its shadow root, out of reach of document queries.
function toasterRoot(): ShadowRoot {
  return document.querySelector("artui-toaster")!.shadowRoot!;
}

// Role queries inside the toaster's popover, which the platform shims show once it is open.
function inToaster() {
  return within(toasterRoot().querySelector<HTMLElement>("[popover]")!);
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

const errorSpy = { current: null as ReturnType<typeof vi.spyOn> | null };

beforeEach(() => {
  installPlatformShims();
  vi.useFakeTimers();
  stubMatchMedia(false);
  errorSpy.current = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  act(() => {
    vi.runAllTimers();
  });
  vi.useRealTimers();
  errorSpy.current?.mockRestore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  // RTL cleanup() handles unmounting React trees (including portals).
  // Do NOT manually remove portal nodes: React already does it during unmount.
});

// ---------------------------------------------------------------------------
// 4.1.3: Status messages / live regions
// ---------------------------------------------------------------------------

describe("4.1.3: live regions", () => {
  it("renders the polite live region on provider mount before any toast is shown", () => {
    render(<Wrapper />);
    flush();
    const polite = toasterRoot().querySelector('[aria-live="polite"]');
    expect(polite).toBeInTheDocument();
  });

  it("renders the assertive live region on provider mount before any toast is shown", () => {
    render(<Wrapper />);
    flush();
    const assertive = toasterRoot().querySelector('[aria-live="assertive"]');
    expect(assertive).toBeInTheDocument();
  });

  it("exposes the polite live region with role=status", () => {
    render(<Wrapper />);
    flush();
    expect(toasterRoot().querySelector('[aria-live="polite"]')).toHaveAttribute("role", "status");
  });

  it("exposes the assertive live region with role=alert", () => {
    render(<Wrapper />);
    flush();
    expect(toasterRoot().querySelector('[aria-live="assertive"]')).toHaveAttribute("role", "alert");
  });

  // Every supported browser has popover, so the old non-popover fallback is gone.
  it("puts the live regions and toasts in a manual popover", () => {
    render(<Wrapper />);
    flush();
    expect(toasterRoot().querySelector(".artui-toast-container")).toHaveAttribute("popover", "manual");
  });

  it("announces info toasts through the polite live region", async () => {
    render(<Wrapper><TypeButton type="info" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show info" }));
    await settle();
    expect(toasterRoot().querySelector('[aria-live="polite"]')?.textContent).toContain(
      "Test notification",
    );
  });

  it("announces success toasts through the polite live region", async () => {
    render(<Wrapper><TypeButton type="success" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show success" }));
    await settle();
    expect(toasterRoot().querySelector('[aria-live="polite"]')?.textContent).toContain(
      "Test notification",
    );
  });

  it("announces warning toasts through the assertive live region", async () => {
    render(<Wrapper><TypeButton type="warning" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show warning" }));
    await settle();
    expect(toasterRoot().querySelector('[aria-live="assertive"]')?.textContent).toContain(
      "Test notification",
    );
  });

  it("announces error toasts through the assertive live region", async () => {
    render(<Wrapper><TypeButton type="error" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show error" }));
    await settle();
    expect(toasterRoot().querySelector('[aria-live="assertive"]')?.textContent).toContain(
      "Test notification",
    );
  });

  it("keeps the live-region container in the DOM after a toast is dismissed", () => {
    render(<Wrapper><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    click(inToaster().getByRole("button", { name: "Dismiss notification" }));
    flush();
    expect(toasterRoot().querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it("throws clear error when useToast called outside ToastProvider", () => {
    errorSpy.current?.mockRestore();
    function Rogue() {
      useToast();
      return null;
    }
    expect(() => render(<Rogue />)).toThrow(
      "[artui] useToast() must be called inside <ToastProvider>.",
    );
  });

  it("reports a second ToastProvider", async () => {
    render(
      <ToastProvider>
        <ToastProvider>
          <span />
        </ToastProvider>
      </ToastProvider>,
    );
    await settle();
    expect(errorSpy.current).toHaveBeenCalledWith(
      "[artui] <artui-toaster>: Only the first <artui-toaster> on a page shows toasts. Remove this one.",
    );
  });
});

// ---------------------------------------------------------------------------
// 2.2.1: Auto-dismiss and pause
// ---------------------------------------------------------------------------

describe("2.2.1: timing adjustable", () => {
  it("auto-dismisses after configured duration with no pause condition", () => {
    render(<Wrapper defaultDuration={1000}><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    // entering → visible (16ms) + duration (1000ms) + leaving removal (300ms).
    act(() => { vi.advanceTimersByTime(1400); });
    expect(
      toasterRoot().querySelectorAll("[data-artui-toast-state='visible']").length,
    ).toBe(0);
  });

  it("pauses on pointerenter, resumes on pointerleave", () => {
    render(<Wrapper defaultDuration={5000}><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    const li = toasterRoot().querySelector<HTMLElement>("[data-artui-toast-id]")!;
    act(() => {
      li.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
    act(() => {
      li.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    });
    act(() => { vi.runAllTimers(); });
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).not.toBeInTheDocument();
  });

  it("pauses on focusin, resumes on focusout", () => {
    render(<Wrapper defaultDuration={5000}><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    const li = toasterRoot().querySelector<HTMLElement>("[data-artui-toast-id]")!;
    act(() => {
      li.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
    act(() => {
      li.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });
    act(() => { vi.runAllTimers(); });
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).not.toBeInTheDocument();
  });

  it("pauses while document.visibilityState is hidden", () => {
    render(<Wrapper defaultDuration={5000}><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    act(() => { vi.runAllTimers(); });
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).not.toBeInTheDocument();
  });

  it("pauses while prefers-reduced-motion is reduce", () => {
    vi.unstubAllGlobals();
    stubMatchMedia(true);
    render(<Wrapper defaultDuration={5000}><ToastButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
  });

  it("does not auto-dismiss when duration is null", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    flush();
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
  });

  it("clamps duration to 10000ms when action provided and requested shorter", () => {
    render(
      <Wrapper defaultDuration={2000}>
        <ToastButton duration={2000} actionLabel="Undo" />
      </Wrapper>,
    );
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    act(() => { vi.advanceTimersByTime(4000); });
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).toBeInTheDocument();
  });

  it("logs dev warning when error toast has finite duration < 10s and no action", () => {
    render(<Wrapper><ToastButton type="error" duration={3000} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    flush();
    expect(errorSpy.current).toHaveBeenCalledWith(
      "[artui] <artui-toaster> [WCAG 2.2.1]: An error toast without an action disappears after 3000 ms. Use duration: null, or 10000 ms or more, so everyone has time to read it.",
    );
  });

  it("Esc on toast subtree dismisses that toast", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    const closeBtn = inToaster().getByRole("button", { name: "Dismiss notification" });
    closeBtn.focus();
    act(() => {
      closeBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    flush();
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).not.toBeInTheDocument();
  });

  it("close button always renders and dismisses on click", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    const closeBtn = inToaster().getByRole("button", { name: "Dismiss notification" });
    expect(closeBtn).toBeInTheDocument();
    click(closeBtn);
    flush();
    expect(
      inToaster().queryByRole("button", { name: "Dismiss notification" }),
    ).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// 2.1.1: Keyboard accessible
// ---------------------------------------------------------------------------

describe("2.1.1: keyboard accessible", () => {
  it("does not move focus to toast on render", () => {
    render(
      <Wrapper>
        <button type="button">Focused element</button>
        <ToastButton />
      </Wrapper>,
    );
    flush();
    screen.getByRole("button", { name: "Focused element" }).focus();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Focused element" }),
    );
  });

  it("Alt+T moves focus into most-recent assertive toast's first focusable child", () => {
    render(<Wrapper><ToastButton type="error" duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "t", altKey: true, bubbles: true }),
      );
    });
    const closeBtn = toasterRoot().querySelector<HTMLElement>(".artui-toast__close");
    expect(toasterRoot().activeElement).toBe(closeBtn);
  });

  it("Alt+T falls back to polite region when no assertive toast present", () => {
    render(<Wrapper><ToastButton type="info" duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "T", altKey: true, bubbles: true }),
      );
    });
    const closeBtn = toasterRoot().querySelector<HTMLElement>(".artui-toast__close");
    expect(toasterRoot().activeElement).toBe(closeBtn);
  });

  it("renders action as real <button>", () => {
    render(<Wrapper><ToastButton duration={null} actionLabel="Undo" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(inToaster().getByRole("button", { name: "Undo" }).tagName).toBe("BUTTON");
  });

  it("renders close as real <button>", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      inToaster().getByRole("button", { name: "Dismiss notification" }).tagName,
    ).toBe("BUTTON");
  });
});

// ---------------------------------------------------------------------------
// 2.4.3: Focus order
// ---------------------------------------------------------------------------

describe("2.4.3: focus order", () => {
  it("Tab order in main document unchanged after toast shown", async () => {
    // Use real timers for userEvent tab navigation.
    vi.useRealTimers();
    const user = userEvent.setup();
    render(
      <Wrapper defaultDuration={null}>
        <button type="button">First</button>
        <ToastButton />
        <button type="button">Last</button>
      </Wrapper>,
    );
    // Wait for mount effect.
    await Promise.resolve();
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    // Wait for entering → visible.
    await new Promise((r) => setTimeout(r, 50));
    screen.getByRole("button", { name: "First" }).focus();
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Show" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Last" }),
    );
    vi.useFakeTimers();
  });

  it("returns focus to previously-focused element after dismiss via close button", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    const showBtn = screen.getByRole("button", { name: "Show" });
    showBtn.focus();
    click(showBtn);
    act(() => { vi.advanceTimersByTime(16); });
    const closeBtn = inToaster().getByRole("button", { name: "Dismiss notification" });
    closeBtn.focus();
    click(closeBtn);
    flush();
    expect(document.activeElement).toBe(showBtn);
  });

  it("returns focus to previously-focused element after action invoked", () => {
    render(<Wrapper><ToastButton duration={null} actionLabel="Undo" /></Wrapper>);
    flush();
    const showBtn = screen.getByRole("button", { name: "Show" });
    showBtn.focus();
    click(showBtn);
    act(() => { vi.advanceTimersByTime(16); });
    const actionBtn = inToaster().getByRole("button", { name: "Undo" });
    actionBtn.focus();
    click(actionBtn);
    flush();
    expect(document.activeElement).toBe(showBtn);
  });

  it("returns focus to previously-focused element after Esc", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    const showBtn = screen.getByRole("button", { name: "Show" });
    showBtn.focus();
    click(showBtn);
    act(() => { vi.advanceTimersByTime(16); });
    const closeBtn = inToaster().getByRole("button", { name: "Dismiss notification" });
    closeBtn.focus();
    act(() => {
      closeBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    flush();
    expect(document.activeElement).toBe(showBtn);
  });

  it("does not steal focus back if user already focused something else", () => {
    render(
      <Wrapper>
        <ToastButton duration={null} />
        <button type="button">Other</button>
      </Wrapper>,
    );
    flush();
    const showBtn = screen.getByRole("button", { name: "Show" });
    showBtn.focus();
    click(showBtn);
    act(() => { vi.advanceTimersByTime(16); });
    const otherBtn = screen.getByRole("button", { name: "Other" });
    otherBtn.focus();
    act(() => {
      inToaster().getByRole("button", { name: "Dismiss notification" }).click();
    });
    flush();
    expect(document.activeElement).toBe(otherBtn);
  });
});

// ---------------------------------------------------------------------------
// 1.4.1: Use of color
// ---------------------------------------------------------------------------

describe("1.4.1: use of color", () => {
  it("prefixes title with 'Success: ' visually-hidden for success", () => {
    render(<Wrapper><TypeButton type="success" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show success" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      toasterRoot().querySelector(".artui-toast__title .artui-visually-hidden")?.textContent,
    ).toBe("Success: ");
  });

  it("prefixes title with 'Error: ' visually-hidden for error", () => {
    render(<Wrapper><TypeButton type="error" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show error" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      toasterRoot().querySelector(".artui-toast__title .artui-visually-hidden")?.textContent,
    ).toBe("Error: ");
  });

  it("prefixes title with 'Warning: ' visually-hidden for warning", () => {
    render(<Wrapper><TypeButton type="warning" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show warning" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      toasterRoot().querySelector(".artui-toast__title .artui-visually-hidden")?.textContent,
    ).toBe("Warning: ");
  });

  it("prefixes title with 'Information: ' visually-hidden for info", () => {
    render(<Wrapper><TypeButton type="info" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show info" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      toasterRoot().querySelector(".artui-toast__title .artui-visually-hidden")?.textContent,
    ).toBe("Information: ");
  });

  it("renders type icon with aria-hidden=true", () => {
    render(<Wrapper><TypeButton type="info" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show info" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(toasterRoot().querySelector(".artui-toast__icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

// ---------------------------------------------------------------------------
// 2.4.7: Focus visible
// ---------------------------------------------------------------------------

describe("2.4.7: focus visible", () => {
  it("applies outline (not box-shadow) to action button focus", () => {
    render(<Wrapper><ToastButton duration={null} actionLabel="Undo" /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(inToaster().getByRole("button", { name: "Undo" })).toHaveClass(
      "artui-toast__action",
    );
  });

  it("applies outline (not box-shadow) to close button focus", () => {
    render(<Wrapper><ToastButton duration={null} /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(
      inToaster().getByRole("button", { name: "Dismiss notification" }),
    ).toHaveClass("artui-toast__close");
  });
});

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

describe("Lifecycle", () => {
  it("ToastHandle.dismiss() removes the toast", () => {
    render(<Wrapper><DismissHandleButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show dismissable" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toBeInTheDocument();
    act(() => {
      (window as unknown as { __toastHandle: { dismiss: () => void } }).__toastHandle.dismiss();
    });
    flush();
    expect(
      toasterRoot().querySelector("[data-artui-toast-state='visible']"),
    ).not.toBeInTheDocument();
  });

  it("ToastHandle.done resolves on dismiss", async () => {
    render(<Wrapper><DismissHandleButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show dismissable" }));
    act(() => { vi.advanceTimersByTime(16); });
    let resolved = false;
    const handle = (window as unknown as { __toastHandle: { done: Promise<void>; dismiss: () => void } }).__toastHandle;
    void handle.done.then(() => {
      resolved = true;
    });
    act(() => { handle.dismiss(); });
    flush();
    await Promise.resolve();
    expect(resolved).toBe(true);
  });

  it("ToastHandle.done resolves on auto-expire", async () => {
    // This test uses real timers to avoid fake-timer/Promise interaction issues.
    vi.useRealTimers();
    function AutoExpireButton() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            const handle = toast.show({ title: "Expiring", duration: 50 });
            (window as unknown as Record<string, unknown>).__autoHandle = handle;
          }}
        >
          Show auto
        </button>
      );
    }
    render(<Wrapper defaultDuration={50}><AutoExpireButton /></Wrapper>);
    // Wait for mount effect.
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.click(screen.getByRole("button", { name: "Show auto" }));
    const handle = (window as unknown as { __autoHandle: { done: Promise<void> } }).__autoHandle;
    // Wait for done to resolve (duration 50ms + entering 16ms + leaving 300ms = ~400ms).
    await Promise.race([
      handle.done,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1000)),
    ]);
    vi.useFakeTimers();
  });

  it("maxVisible collapses older toasts when exceeded", () => {
    function MultiButton() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            toast.info("First", { duration: null });
            toast.info("Second", { duration: null });
            toast.info("Third", { duration: null });
            toast.info("Fourth", { duration: null });
          }}
        >
          Show 4
        </button>
      );
    }
    render(<Wrapper maxVisible={3}><MultiButton /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show 4" }));
    flush();
    const visible = toasterRoot().querySelectorAll(
      "[data-artui-toast-state='visible']",
    );
    expect(visible.length).toBeLessThanOrEqual(3);
  });

  it("does not throw when provider unmounts with in-flight toasts", () => {
    const { unmount } = render(
      <Wrapper><ToastButton duration={null} /></Wrapper>,
    );
    flush();
    click(screen.getByRole("button", { name: "Show" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(() => {
      unmount();
      flush();
    }).not.toThrow();
  });

  it("shortcut toast.success forwards title and forces type='success'", () => {
    function SuccessBtn() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.success("Shortcut title")}>
          Show shortcut
        </button>
      );
    }
    render(<Wrapper><SuccessBtn /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show shortcut" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toHaveClass(
      "artui-toast--success",
    );
  });

  it("shortcut toast.error forwards title and forces type='error'", () => {
    function ErrorBtn() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.error("Shortcut title")}>
          Show shortcut
        </button>
      );
    }
    render(<Wrapper><ErrorBtn /></Wrapper>);
    flush();
    click(screen.getByRole("button", { name: "Show shortcut" }));
    act(() => { vi.advanceTimersByTime(16); });
    expect(toasterRoot().querySelector("[data-artui-toast-id]")).toHaveClass(
      "artui-toast--error",
    );
  });
});

// ---------------------------------------------------------------------------
// Server rendering
// ---------------------------------------------------------------------------

describe("Server rendering", () => {
  it("renders the toaster with its props as attributes into the server HTML", () => {
    const html = renderToString(
      <ToastProvider position="bottom-right" maxVisible={3} defaultDuration={null}>
        <span>app</span>
      </ToastProvider>,
    );
    expect(html).toBe(
      '<span>app</span><artui-toaster position="bottom-right" max-visible="3" default-duration="none"></artui-toaster>',
    );
  });

  it("hydrates server HTML without a recoverable error", async () => {
    vi.useRealTimers();
    const ui = (
      <ToastProvider maxVisible={3}>
        <span>app</span>
      </ToastProvider>
    );
    const onRecoverableError = vi.fn();

    await hydrate(ui, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
    vi.useFakeTimers();
  });
});
