import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { emulateLightDismiss } from '../../lib/light-dismiss';
import { installPlatformShims } from '../platform-shims';

// jsdom lays nothing out, so every box is 0×0 at the origin: (10, 10) is outside it.
const OUTSIDE = { bubbles: true, clientX: 10, clientY: 10 };
const INSIDE = { bubbles: true, clientX: 0, clientY: 0 };

function press(dialog: HTMLDialogElement, down: PointerEventInit, up: PointerEventInit): void {
  dialog.dispatchEvent(new PointerEvent('pointerdown', down));
  dialog.dispatchEvent(new PointerEvent('pointerup', up));
}

describe('light-dismiss', () => {
  let controller: AbortController;
  let host: HTMLElement;
  let dialog: HTMLDialogElement;

  beforeAll(() => {
    installPlatformShims();
  });

  beforeEach(() => {
    controller = new AbortController();
    host = document.createElement('div');
    dialog = document.createElement('dialog');
    dialog.setAttribute('closedby', 'any');
    host.append(dialog);
    document.body.append(host);
    dialog.showModal();
  });

  afterEach(() => {
    controller.abort();
    document.body.innerHTML = '';
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'closedBy');
  });

  it('closes on a press and release on the backdrop', () => {
    emulateLightDismiss(host, controller.signal);

    press(dialog, OUTSIDE, OUTSIDE);

    expect(dialog.open).toBe(false);
  });

  it('stays open when a press inside ends on the backdrop', () => {
    emulateLightDismiss(host, controller.signal);

    press(dialog, INSIDE, OUTSIDE);

    expect(dialog.open).toBe(true);
  });

  it('stays open without closedby="any"', () => {
    dialog.setAttribute('closedby', 'closerequest');
    emulateLightDismiss(host, controller.signal);

    press(dialog, OUTSIDE, OUTSIDE);

    expect(dialog.open).toBe(true);
  });

  it('leaves the backdrop to a browser that supports closedby', () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'closedBy', { configurable: true, value: 'any' });
    emulateLightDismiss(host, controller.signal);

    press(dialog, OUTSIDE, OUTSIDE);

    expect(dialog.open).toBe(true);
  });

  it('stops once the signal aborts', () => {
    emulateLightDismiss(host, controller.signal);
    controller.abort();

    press(dialog, OUTSIDE, OUTSIDE);

    expect(dialog.open).toBe(true);
  });
});
