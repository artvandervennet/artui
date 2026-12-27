import { createElement, forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react';

import { withClassName } from '../../../lib/class-name';
import { reportProblem } from '../../../lib/dev-report';
import { useElementEvent } from '../../../lib/use-element-event';
import { WCAG_NAME_ROLE_VALUE } from '../../../lib/wcag';

import '../dialog-element';

import type {
  ButtonHTMLAttributes,
  ForwardedRef,
  ReactElement,
  ReactNode,
  RefObject,
} from 'react';
import type { AccessibleNameProps, AccessibleText } from '../../../lib/a11y-types';

type DialogLabelProps =
  | { title: AccessibleText; 'aria-labelledby'?: never }
  | { title?: never; 'aria-labelledby': string };

// An alert dialog interrupts to confirm something: it must say what will
// happen, and it renders the cancel button itself so focus starts there.
type DialogModeProps =
  | {
      alert?: false;
      description?: AccessibleText;
      initialFocusRef?: RefObject<HTMLElement | null>;
      /** Whether clicking the backdrop closes the dialog. Defaults to true. */
      closeOnBackdropClick?: boolean;
      cancelLabel?: never;
    }
  | {
      /** role="alertdialog": no close button and no backdrop dismiss; Escape still cancels. */
      alert: true;
      description: AccessibleText;
      /** Text of the cancel button, the least destructive action, which gets focus on open. */
      cancelLabel: AccessibleText;
      initialFocusRef?: never;
      closeOnBackdropClick?: never;
    };

type DialogBaseProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** On a narrow screen, a panel that comes up from the bottom edge. */
  drawer?: boolean;
  className?: string;
  /**
   * Applied to the <dialog> element. Pass the same value to DialogTrigger's
   * controls prop so the trigger opens this dialog.
   */
  id?: string;
};

export type DialogProps = DialogBaseProps & DialogLabelProps & DialogModeProps;

/**
 * React layer for `<artui-dialog>`. It renders the `<dialog>`, its heading,
 * description and close button, so the markup is in the server HTML and
 * works before hydration, and turns the element's rules into compile errors:
 * a title or aria-labelledby is required, never both. With `alert`, a
 * description and a cancelLabel are required too, and the cancel button
 * replaces the close button.
 *
 * `onClose` runs on the native `close` event, after the dialog has closed:
 * set `open` to false there.
 */
export function Dialog(props: DialogProps): ReactElement {
  const {
    open,
    onClose,
    children,
    description,
    initialFocusRef,
    returnFocusRef,
    closeOnBackdropClick = true,
    alert: isAlert = false,
    cancelLabel,
    drawer: isDrawer = false,
    className,
    id,
    ...labelProps
  } = props;
  const { title, 'aria-labelledby': ariaLabelledBy } = labelProps as {
    title?: string;
    'aria-labelledby'?: string;
  };

  const uid = useId();
  const dialogId = id ?? `${uid}dialog`;
  const titleId = `${uid}title`;
  const descriptionId = `${uid}description`;
  const dialogRef = useRef<HTMLDialogElement>(null);

  // A ref can't be an attribute: mark its node with `autofocus`, which the
  // element (and the browser) focus when the dialog opens. Re-run on `open`
  // because the target is often rendered only once the dialog opens.
  useLayoutEffect(() => {
    const target = initialFocusRef?.current;
    if (!target) return;
    target.setAttribute('autofocus', '');
    return () => target.removeAttribute('autofocus');
  }, [initialFocusRef, open]);

  // `close` fires after the element has put focus back on the trigger, so
  // an explicit returnFocusRef still gets the last word.
  useElementEvent(dialogRef, 'close', () => {
    returnFocusRef?.current?.focus();
    onClose();
  });

  // Ids, names and `closedby` are rendered complete, so the element has
  // nothing left to change on the server HTML after hydration. The one
  // exception is `open`, which showModal() sets before React hydrates.
  const dialog = (
    <dialog
      ref={dialogRef}
      suppressHydrationWarning
      id={dialogId}
      className={withClassName('artui-dialog', className)}
      aria-labelledby={title ? titleId : ariaLabelledBy}
      aria-describedby={description ? descriptionId : undefined}
      role={isAlert ? 'alertdialog' : undefined}
      // eslint-disable-next-line react/no-unknown-property -- a real <dialog> attribute, typed by @types/react but not yet known to the lint rule
      closedby={closeOnBackdropClick && !isAlert ? 'any' : 'closerequest'}
    >
      {title ? (
        <h2 id={titleId} className="artui-dialog-title">
          {title}
        </h2>
      ) : null}
      {description ? (
        <p id={descriptionId} className="artui-dialog-description" data-artui-description="">
          {description}
        </p>
      ) : null}
      {isAlert ? null : (
        <button
          type="button"
          className="artui-dialog-close"
          aria-label="Close"
          {...getCommandAttributes(dialogId, 'close')}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="4" x2="16" y2="16" />
            <line x1="16" y1="4" x2="4" y2="16" />
          </svg>
        </button>
      )}
      <div className="artui-dialog-body">
        {children}
        {/* `autoFocus` puts autofocus in the server HTML, so the browser
            focuses it even before hydration; the element does after. */}
        {isAlert ? (
          <button
            type="button"
            className="artui-dialog-cancel"
            data-artui-cancel=""
            // eslint-disable-next-line jsx-a11y/no-autofocus -- in a modal dialog autofocus picks the first focus, as the dialog guidance asks for a destructive confirmation
            autoFocus
            {...getCommandAttributes(dialogId, 'close')}
          >
            {cancelLabel}
          </button>
        ) : null}
      </div>
    </dialog>
  );

  return createElement(
    'artui-dialog',
    {
      open: open ? '' : undefined,
      alert: isAlert ? '' : undefined,
      drawer: isDrawer ? '' : undefined,
      'close-on-backdrop': closeOnBackdropClick ? undefined : 'false',
    },
    dialog,
  );
}

// Attributes the element and DialogTrigger own.
type BlockedTriggerAttrs = 'aria-haspopup' | 'aria-expanded' | 'aria-controls' | 'type';

type DialogTriggerOwnProps = {
  /** The id passed to the <Dialog id="..."> this trigger opens. */
  controls: string;
  /** Current open state of the dialog, exposed as aria-expanded. */
  open: boolean;
};

/**
 * Props for DialogTrigger. AccessibleNameProps makes children, aria-label or
 * aria-labelledby required, and the attributes the trigger wires itself are
 * left out so they can't be overridden.
 */
export type DialogTriggerProps = DialogTriggerOwnProps &
  AccessibleNameProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof DialogTriggerOwnProps | BlockedTriggerAttrs>;

/**
 * A `<button commandfor command="show-modal">` for a Dialog: the browser
 * opens the dialog on click, even before hydration. Call
 * `event.preventDefault()` in `onClick` to stop it opening.
 *
 *   <DialogTrigger controls="confirm" open={open} onClick={() => setOpen(true)}>
 *     Delete item
 *   </DialogTrigger>
 *   <Dialog id="confirm" open={open} onClose={() => setOpen(false)} title="…">…</Dialog>
 */
export const DialogTrigger = forwardRef<HTMLButtonElement, DialogTriggerProps>(
  function DialogTrigger(props, forwardedRef) {
    const { controls, open, ...buttonProps } = props;
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const ref = useCallback(
      (button: HTMLButtonElement | null) => {
        buttonRef.current = button;
        assignRef(forwardedRef, button);
      },
      [forwardedRef],
    );

    // The trigger sits outside <artui-dialog>, so no element sees a trigger
    // whose dialog is missing: check it here.
    useEffect(() => {
      const button = buttonRef.current;
      if (!button) return;
      const root = button.getRootNode() as Document | ShadowRoot;
      const problem = root.getElementById(controls)
        ? null
        : {
            wcag: WCAG_NAME_ROLE_VALUE,
            message: `commandfor="${controls}" points at no element. Pass the same id to the Dialog's id prop.`,
          };
      reportProblem(button, problem);
    }, [controls]);

    return (
      <button
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={controls}
        {...getCommandAttributes(controls, 'show-modal')}
        {...buttonProps}
      />
    );
  },
);

// NOTE: @types/react has no `command`/`commandfor` yet. React passes
// unknown lowercase attributes through unchanged.
function getCommandAttributes(target: string, command: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: target, command } as ButtonHTMLAttributes<HTMLButtonElement>;
}

function assignRef<T>(ref: ForwardedRef<T>, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}
