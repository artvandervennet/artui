/**
 * Light dismiss for `<dialog closedby="any">` in browsers without `closedby`
 * (Safari): a click on the backdrop closes the dialog, as it does natively.
 */

/**
 * Closes an open `<dialog closedby="any">` at or under `target` when a press
 * and its release both land on its backdrop. Does nothing where the browser
 * supports `closedby` itself.
 */
export function emulateLightDismiss(target: EventTarget, signal: AbortSignal): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  // Both ends must be outside, so a text selection dragged onto the backdrop
  // does not close the dialog.
  let pressed: HTMLDialogElement | null = null;
  target.addEventListener(
    'pointerdown',
    (event) => {
      pressed = getBackdropDialog(event as PointerEvent);
    },
    { signal },
  );
  target.addEventListener(
    'pointerup',
    (event) => {
      const dialog = getBackdropDialog(event as PointerEvent);
      if (dialog !== null && dialog === pressed) dialog.close();
      pressed = null;
    },
    { signal },
  );
}

// The dialog is also the target of a press on its own padding, so the
// pointer position decides, not the target alone.
function getBackdropDialog(event: PointerEvent): HTMLDialogElement | null {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open || dialog.getAttribute('closedby') !== 'any') {
    return null;
  }
  const box = dialog.getBoundingClientRect();
  const isOutside =
    event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  return isOutside ? dialog : null;
}
