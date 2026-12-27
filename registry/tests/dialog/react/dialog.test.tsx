import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Dialog, DialogTrigger } from "../../../components/dialog/react/dialog";
import { flush, hydrate } from "../../helpers";
import { installPlatformShims, pressEscape } from "../../platform-shims";

import type { ReactElement } from "react";

// jsdom lays nothing out, so every box is 0×0 at the origin: (10, 10) is outside it.
const OUTSIDE = { bubbles: true, clientX: 10, clientY: 10 };

function clickBackdrop(dialog: HTMLElement): void {
  dialog.dispatchEvent(new PointerEvent("pointerdown", OUTSIDE));
  dialog.dispatchEvent(new PointerEvent("pointerup", OUTSIDE));
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("Dialog", () => {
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
  // Accessible name: title prop
  // -------------------------------------------------------------------------

  it("renders an h2 heading when title prop is provided", async () => {
    render(
      <Dialog open onClose={() => {}} title="Confirm deletion">
        <p>Are you sure?</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("heading", { level: 2, name: "Confirm deletion" })).toBeInTheDocument();
  });

  it("wires aria-labelledby on the dialog to the generated title id", async () => {
    render(
      <Dialog open onClose={() => {}} title="Confirm deletion">
        <p>Are you sure?</p>
      </Dialog>,
    );
    await flush();
    const dialog = screen.getByRole("dialog");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(document.getElementById(labelledBy!)).toHaveTextContent("Confirm deletion");
  });

  // -------------------------------------------------------------------------
  // Accessible name: aria-labelledby prop
  // -------------------------------------------------------------------------

  it("uses the provided aria-labelledby value when title is absent", async () => {
    render(
      <div>
        <h2 id="external-heading">External heading</h2>
        <Dialog open onClose={() => {}} aria-labelledby="external-heading">
          <p>Content</p>
        </Dialog>
      </div>,
    );
    await flush();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-labelledby", "external-heading");
  });

  // -------------------------------------------------------------------------
  // Description wiring
  // -------------------------------------------------------------------------

  it("renders description and wires aria-describedby when description prop is set", async () => {
    render(
      <Dialog
        open
        onClose={() => {}}
        title="Settings"
        description="Adjust your preferences below."
      >
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    const dialog = screen.getByRole("dialog");
    const descId = dialog.getAttribute("aria-describedby");
    expect(document.getElementById(descId!)).toHaveTextContent("Adjust your preferences below.");
  });

  it("does not set aria-describedby when description is absent", async () => {
    render(
      <Dialog open onClose={() => {}} title="Settings">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    const dialog = screen.getByRole("dialog");
    expect(dialog).not.toHaveAttribute("aria-describedby");
  });

  // -------------------------------------------------------------------------
  // ARIA attributes
  // -------------------------------------------------------------------------

  // showModal() makes the dialog modal for assistive technology; a second
  // aria-modal only goes stale when the dialog is not open as a modal.
  it("leaves aria-modal to the native modal dialog", async () => {
    render(
      <Dialog open onClose={() => {}} title="Modal">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");
  });

  it("passes open to the element as an attribute", async () => {
    render(
      <Dialog open onClose={() => {}} title="Host">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(document.querySelector("artui-dialog")).toHaveAttribute("open");
  });

  // -------------------------------------------------------------------------
  // Open / close lifecycle
  // -------------------------------------------------------------------------

  it("dialog element is present but not open when open is false", async () => {
    render(
      <Dialog open={false} onClose={() => {}} title="Hidden">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    // The <dialog> is always in the DOM: a closed native <dialog> (no `open`
    // attribute) is display:none per the UA stylesheet and AT-invisible, so
    // the external contract is unchanged. We must keep it mounted so that
    // dialog.close() can fire before any unmount, preventing NVDA from getting
    // stranded in modal mode.
    const dialog = document.querySelector("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute("open");
  });

  it("renders the dialog when open is true", async () => {
    render(
      <Dialog open onClose={() => {}} title="Visible">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    render(
      <Dialog open onClose={handleClose} title="Close test">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("calls onClose when Escape is pressed", async () => {
    const handleClose = vi.fn();
    render(
      <Dialog open onClose={handleClose} title="Escape test">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    pressEscape(screen.getByRole<HTMLDialogElement>("dialog"));
    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("calls onClose when backdrop is clicked and closeOnBackdropClick is true", async () => {
    const handleClose = vi.fn();
    render(
      <Dialog open onClose={handleClose} title="Backdrop test" closeOnBackdropClick>
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    clickBackdrop(screen.getByRole("dialog"));
    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("closes a drawer when the backdrop is clicked", async () => {
    const handleClose = vi.fn();
    render(
      <Dialog drawer open onClose={handleClose} title="Drawer test">
        <button type="button">Action</button>
      </Dialog>,
    );
    await flush();
    clickBackdrop(screen.getByRole("dialog"));
    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("marks the host as a drawer only when asked", () => {
    const { container, rerender } = render(
      <Dialog drawer open={false} onClose={() => {}} title="Drawer test">
        <button type="button">Action</button>
      </Dialog>,
    );
    expect(container.querySelector("artui-dialog")).toHaveAttribute("drawer", "");
    rerender(
      <Dialog open={false} onClose={() => {}} title="Drawer test">
        <button type="button">Action</button>
      </Dialog>,
    );
    expect(container.querySelector("artui-dialog")).not.toHaveAttribute("drawer");
  });

  it("does not call onClose when backdrop is clicked and closeOnBackdropClick is false", async () => {
    const handleClose = vi.fn();
    render(
      <Dialog open onClose={handleClose} title="Backdrop disabled" closeOnBackdropClick={false}>
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    clickBackdrop(screen.getByRole("dialog"));
    expect(handleClose).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Close button
  // -------------------------------------------------------------------------

  it("renders a close button with aria-label=Close", async () => {
    render(
      <Dialog open onClose={() => {}} title="Close button">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("close button has an SVG icon that is aria-hidden", async () => {
    render(
      <Dialog open onClose={() => {}} title="Icon test">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    const closeBtn = screen.getByRole("button", { name: "Close" });
    const svg = closeBtn.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  // -------------------------------------------------------------------------
  // Focus management
  // -------------------------------------------------------------------------

  it("moves focus to the first focusable child on open", async () => {
    render(
      <Dialog open onClose={() => {}} title="Focus test">
        <button type="button">Action</button>
      </Dialog>,
    );
    await flush();
    const actionBtn = screen.getByRole("button", { name: "Action" });
    expect(document.activeElement).toBe(actionBtn);
  });

  it("moves focus to initialFocusRef target when provided", async () => {
    function Wrapper() {
      const ref = { current: null as HTMLButtonElement | null };
      return (
        <Dialog open onClose={() => {}} title="Initial focus" initialFocusRef={ref}>
          <button type="button" ref={(el) => { ref.current = el; }}>
            Secondary
          </button>
          <button type="button">Primary</button>
        </Dialog>
      );
    }
    render(<Wrapper />);
    await flush();
    expect(document.activeElement).toHaveTextContent("Secondary");
  });

  it("moves focus to initialFocusRef target when it is not the first control", async () => {
    function Wrapper(): ReactElement {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <Dialog open onClose={() => {}} title="Initial focus" initialFocusRef={ref}>
          <button type="button">Delete</button>
          <button type="button" ref={ref}>
            Keep
          </button>
        </Dialog>
      );
    }
    render(<Wrapper />);
    await flush();
    expect(document.activeElement).toHaveTextContent("Keep");
  });

  it("restores focus to the previously focused element on close", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Open dialog";
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(
      <Dialog open onClose={() => {}} title="Return focus">
        <button type="button">Action</button>
      </Dialog>,
    );
    await flush();

    rerender(
      <Dialog open={false} onClose={() => {}} title="Return focus">
        <button type="button">Action</button>
      </Dialog>,
    );
    await flush();

    expect(document.activeElement).toBe(trigger);
    document.body.removeChild(trigger);
  });

  it("opens again after onClose set open to false", async () => {
    const user = userEvent.setup();
    function Controlled(): ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <DialogTrigger controls="again" open={open} onClick={() => setOpen(true)}>
            Open
          </DialogTrigger>
          <Dialog id="again" open={open} onClose={() => setOpen(false)} title="Again">
            <button type="button">Action</button>
          </Dialog>
        </>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await flush();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await flush();

    await user.click(screen.getByRole("button", { name: "Open" }));
    await flush();

    expect(screen.getByRole("dialog")).toHaveAttribute("open");
  });

  it("moves focus to returnFocusRef target on close", async () => {
    const user = userEvent.setup();
    const target = document.createElement("button");
    target.textContent = "Next step";
    document.body.appendChild(target);
    render(
      <Dialog open onClose={() => {}} title="Return focus" returnFocusRef={{ current: target }}>
        <button type="button">Action</button>
      </Dialog>,
    );
    await flush();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await flush();

    expect(document.activeElement).toBe(target);
  });

  // -------------------------------------------------------------------------
  // Runtime overlays
  // -------------------------------------------------------------------------

  it("fires dev overlay with WCAG 1.3.1 for empty children", async () => {
    render(
      <Dialog open onClose={() => {}} title="Empty">
        {false}
      </Dialog>,
    );
    await flush();
    const hit = errorSpy.mock.calls.find((call: unknown[]) =>
      String(call[0]).includes("1.3.1"),
    );
    expect(hit).toBeDefined();
  });

  it("fires dev overlay with WCAG 4.1.2 when aria-labelledby points to a nonexistent element", async () => {
    render(
      <Dialog open onClose={() => {}} aria-labelledby="does-not-exist">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    const hit = errorSpy.mock.calls.find((call: unknown[]) =>
      String(call[0]).includes("4.1.2"),
    );
    expect(hit).toBeDefined();
  });

  it("fires dev overlay with WCAG 2.1.1 when no focusable elements are in the dialog body", async () => {
    render(
      <Dialog open onClose={() => {}} title="No focusable">
        <p>Just text, no buttons</p>
      </Dialog>,
    );
    await flush();
    const hit = errorSpy.mock.calls.find((call: unknown[]) =>
      String(call[0]).includes("2.1.1"),
    );
    expect(hit).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // className passthrough
  // -------------------------------------------------------------------------

  it("appends custom className to the dialog element", async () => {
    render(
      <Dialog open onClose={() => {}} title="Styled" className="my-dialog">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("dialog")).toHaveClass("my-dialog");
  });

  it("always includes the artui-dialog base class", async () => {
    render(
      <Dialog open onClose={() => {}} title="Base class">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("dialog")).toHaveClass("artui-dialog");
  });

  it("applies the provided id to the <dialog> element", async () => {
    render(
      <Dialog open onClose={() => {}} title="Id test" id="my-dialog">
        <p>Content</p>
      </Dialog>,
    );
    await flush();
    expect(screen.getByRole("dialog")).toHaveAttribute("id", "my-dialog");
  });
});

describe("Dialog with alert", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  function AlertDialog({ open = true, onClose = () => {} }: { open?: boolean; onClose?: () => void }): ReactElement {
    return (
      <Dialog
        alert
        id="delete-project"
        open={open}
        onClose={onClose}
        title="Delete project?"
        description="Its files are removed for good."
        cancelLabel="Keep project"
      >
        <button type="button">Delete</button>
      </Dialog>
    );
  }

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = "";
  });

  it("renders the dialog with the alertdialog role", async () => {
    render(<AlertDialog />);
    await flush();

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("describes the dialog with the description", async () => {
    render(<AlertDialog />);
    await flush();

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription("Its files are removed for good.");
  });

  it("renders no close button", async () => {
    render(<AlertDialog />);
    await flush();

    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("renders the cancel button with cancelLabel as its text", async () => {
    render(<AlertDialog />);
    await flush();

    expect(screen.getByRole("button", { name: "Keep project" })).toBeInTheDocument();
  });

  it("moves focus to the cancel button, after an action before it", async () => {
    render(<AlertDialog />);
    await flush();

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Keep project" }));
  });

  it("calls onClose when the cancel button is clicked", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    render(<AlertDialog onClose={handleClose} />);
    await flush();

    await user.click(screen.getByRole("button", { name: "Keep project" }));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("calls onClose when Escape is pressed", async () => {
    const handleClose = vi.fn();
    render(<AlertDialog onClose={handleClose} />);
    await flush();

    pressEscape(screen.getByRole<HTMLDialogElement>("alertdialog"));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it("does not call onClose when the backdrop is clicked", async () => {
    const handleClose = vi.fn();
    render(<AlertDialog onClose={handleClose} />);
    await flush();

    clickBackdrop(screen.getByRole("alertdialog"));

    expect(handleClose).not.toHaveBeenCalled();
  });

  it("reports no misuse", async () => {
    render(<AlertDialog />);
    await flush();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("renders the role into the server HTML", () => {
    const html = renderToString(<AlertDialog open={false} />);

    expect(parse(html).querySelector("artui-dialog[alert] > dialog")?.getAttribute("role")).toBe("alertdialog");
  });

  it("renders no backdrop dismiss into the server HTML", () => {
    const html = renderToString(<AlertDialog open={false} />);

    expect(parse(html).querySelector("dialog")?.getAttribute("closedby")).toBe("closerequest");
  });

  // The browser focuses it on open even before hydration.
  it("renders the cancel button with autofocus into the server HTML", () => {
    const html = renderToString(<AlertDialog open={false} />);

    expect(parse(html).querySelector("[data-artui-cancel]")?.hasAttribute("autofocus")).toBe(true);
  });

  it("hydrates an open alert dialog without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<AlertDialog />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("hydrates an open alert dialog without a console error", async () => {
    await hydrate(<AlertDialog />);

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("renders no role without alert", async () => {
    render(
      <Dialog open onClose={() => {}} title="Settings">
        <button type="button">Save</button>
      </Dialog>,
    );
    await flush();

    expect(screen.getByRole("dialog")).not.toHaveAttribute("role");
  });

  it("leaves alert off the element without alert", async () => {
    render(
      <Dialog open onClose={() => {}} title="Settings">
        <button type="button">Save</button>
      </Dialog>,
    );
    await flush();

    expect(document.querySelector("artui-dialog")).not.toHaveAttribute("alert");
  });
});

describe("DialogTrigger", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // ARIA attributes
  // -------------------------------------------------------------------------

  it('has aria-haspopup="dialog"', () => {
    render(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
  });

  it("sets aria-controls to the provided controls id", () => {
    render(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-controls",
      "my-dialog",
    );
  });

  it('has aria-expanded="false" when open is false', () => {
    render(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it('has aria-expanded="true" when open is true', () => {
    render(
      <DialogTrigger controls="my-dialog" open onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("updates aria-expanded when open prop toggles from false to true", () => {
    const { rerender } = render(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    rerender(
      <DialogTrigger controls="my-dialog" open onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("updates aria-expanded when open prop toggles from true to false", () => {
    const { rerender } = render(
      <DialogTrigger controls="my-dialog" open onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    rerender(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  // -------------------------------------------------------------------------
  // Native button behavior
  // -------------------------------------------------------------------------

  it('has type="button" to prevent accidental form submission', () => {
    render(
      <DialogTrigger controls="my-dialog" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("fires onClick when clicked", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(
      <DialogTrigger controls="my-dialog" open={false} onClick={handleClick}>
        Open
      </DialogTrigger>,
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(handleClick).toHaveBeenCalledOnce();
  });

  // -------------------------------------------------------------------------
  // aria-controls + dialog id wiring
  // -------------------------------------------------------------------------

  it("aria-controls matches the id on the Dialog element", () => {
    render(
      <>
        <DialogTrigger controls="wired-dialog" open={false} onClick={() => {}}>
          Open
        </DialogTrigger>
        <Dialog open={false} onClose={() => {}} title="Wired" id="wired-dialog">
          <button type="button">Action</button>
        </Dialog>
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Open" });
    const controlsId = trigger.getAttribute("aria-controls");
    expect(document.getElementById(controlsId!)).not.toBeNull();
  });

  // -------------------------------------------------------------------------
  // className passthrough
  // -------------------------------------------------------------------------

  it("applies className to the button element", () => {
    render(
      <DialogTrigger
        controls="my-dialog"
        open={false}
        onClick={() => {}}
        className="custom-trigger"
      >
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveClass(
      "custom-trigger",
    );
  });

  // -------------------------------------------------------------------------
  // Ref forwarding
  // -------------------------------------------------------------------------

  it("forwards ref to the underlying button element", () => {
    const ref = { current: null as HTMLButtonElement | null };
    render(
      <DialogTrigger
        ref={ref}
        controls="my-dialog"
        open={false}
        onClick={() => {}}
      >
        Open
      </DialogTrigger>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  // -------------------------------------------------------------------------
  // Dev guard — controls not resolving
  // -------------------------------------------------------------------------

  it("logs a WCAG 4.1.2 console.error when controls does not resolve to a DOM element", () => {
    render(
      <DialogTrigger controls="does-not-exist" open={false} onClick={() => {}}>
        Open
      </DialogTrigger>,
    );
    const hit = errorSpy.mock.calls.find((call: unknown[]) =>
      String(call[0]).includes("4.1.2"),
    );
    expect(hit).toBeDefined();
  });

  it("does not log a console.error when controls resolves to the Dialog element", () => {
    render(
      <>
        <DialogTrigger controls="resolves-dialog" open={false} onClick={() => {}}>
          Open
        </DialogTrigger>
        <Dialog open={false} onClose={() => {}} title="Resolves" id="resolves-dialog">
          <button type="button">Action</button>
        </Dialog>
      </>,
    );
    const hit = errorSpy.mock.calls.find((call: unknown[]) =>
      String(call[0]).startsWith("[artui] <button> [WCAG 4.1.2]"),
    );
    expect(hit).toBeUndefined();
  });

  it("opens its dialog with a show-modal command", () => {
    render(
      <DialogTrigger controls="my-dialog" open={false}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute("command", "show-modal");
  });

  it("points the command at the controlled dialog", () => {
    render(
      <DialogTrigger controls="my-dialog" open={false}>
        Open
      </DialogTrigger>,
    );
    expect(screen.getByRole("button", { name: "Open" })).toHaveAttribute("commandfor", "my-dialog");
  });

  it("opens the Dialog when clicked", async () => {
    const user = userEvent.setup();
    render(
      <>
        <DialogTrigger controls="clicked-dialog" open={false}>
          Open
        </DialogTrigger>
        <Dialog open={false} onClose={() => {}} title="Clicked" id="clicked-dialog">
          <button type="button">Action</button>
        </Dialog>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    await flush();
    expect(screen.getByRole("dialog")).toHaveAttribute("open");
  });
});

describe("server rendering", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  function Page({ open }: { open: boolean }): ReactElement {
    return (
      <>
        <DialogTrigger controls="confirm" open={open}>
          Delete item
        </DialogTrigger>
        <Dialog
          id="confirm"
          open={open}
          onClose={() => {}}
          title="Confirm deletion"
          description="This cannot be undone."
        >
          <button type="button">Delete</button>
        </Dialog>
      </>
    );
  }

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = "";
  });

  it("renders the trigger's show-modal command into the server HTML", () => {
    const html = renderToString(<Page open={false} />);

    expect(parse(html).querySelector('button[command="show-modal"]')?.getAttribute("commandfor")).toBe("confirm");
  });

  it("renders the close command into the server HTML", () => {
    const html = renderToString(<Page open={false} />);

    expect(parse(html).querySelector('artui-dialog > dialog > button[command="close"]')?.getAttribute("commandfor")).toBe("confirm");
  });

  it("renders the dialog title into the server HTML", () => {
    const html = renderToString(<Page open={false} />);

    expect(parse(html).querySelector("artui-dialog > dialog > h2")?.textContent).toBe("Confirm deletion");
  });

  it("hydrates a closed dialog without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<Page open={false} />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("hydrates an open dialog without a recoverable error", async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<Page open />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("hydrates an open dialog without a mismatch warning", async () => {
    await hydrate(<Page open />);

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
