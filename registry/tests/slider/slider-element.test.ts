import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/slider/slider-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';

const SINGLE =
  '<artui-slider><input type="range" min="0" max="100" step="1" value="40" aria-label="Volume"></artui-slider>';

function range(hostAttributes = 'aria-label="Price range"', first = 'value="20"', second = 'value="80"'): string {
  return (
    `<artui-slider ${hostAttributes}>` +
    `<input type="range" min="0" max="100" ${first} aria-label="Minimum price">` +
    `<input type="range" min="0" max="100" ${second} aria-label="Maximum price">` +
    '</artui-slider>'
  );
}

function getInput(host: HTMLElement, index = 0): HTMLInputElement {
  return host.querySelectorAll('input')[index] as HTMLInputElement;
}

function getPart(host: HTMLElement, name: string): HTMLElement {
  return host.shadowRoot?.querySelector(`[part~="${name}"]`) as HTMLElement;
}

/** What the browser does when the user moves a thumb. */
function moveThumb(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

function startDrag(input: HTMLInputElement): void {
  input.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
}

/** A press on a thumb at `clientX`, on a rail that is 100px long from 0. */
function startDragAt(host: HTMLElement, input: HTMLInputElement, clientX: number): void {
  vi.spyOn(getPart(host, 'rail'), 'getBoundingClientRect').mockReturnValue(
    { left: 0, right: 100, top: 0, bottom: 6, width: 100, height: 6 } as DOMRect,
  );
  input.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, clientX, button: 0 }));
}

function movePointer(clientX: number): void {
  window.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX }));
}

function endDrag(): void {
  window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
}

function pressKey(input: HTMLInputElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  input.dispatchEvent(event);
  return event;
}

function pressRail(host: HTMLElement, clientX: number): void {
  const rail = getPart(host, 'rail');
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(
    { left: 0, right: 100, top: 0, bottom: 6, width: 100, height: 6 } as DOMRect,
  );
  rail.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, clientX, button: 0 }));
}

function recordChanges(host: HTMLElement): number[][] {
  const changes: number[][] = [];
  host.addEventListener('artui-change', (event) => changes.push((event as CustomEvent<{ value: number[] }>).detail.value));
  return changes;
}

describe('<artui-slider>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('single thumb', () => {
    it('leaves the host without a role', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(host).not.toHaveAttribute('role');
    });

    it('marks the input horizontal by default', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(getInput(host)).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('marks the input vertical on a vertical host', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider orientation="vertical">'), 'artui-slider');

      expect(getInput(host)).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('exposes where the fill ends on the host', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(host.style.getPropertyValue('--artui-slider-end')).toBe('0.4');
    });

    it('starts the fill at the minimum', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(host.style.getPropertyValue('--artui-slider-start')).toBe('0');
    });

    it('moves the fill with the thumb', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      moveThumb(getInput(host), '70');

      expect(host.style.getPropertyValue('--artui-slider-end')).toBe('0.7');
    });

    it('emits artui-change with the new value', async () => {
      const host = await mount(SINGLE, 'artui-slider');
      const changes = recordChanges(host);

      moveThumb(getInput(host), '70');

      expect(changes).toEqual([[70]]);
    });

    it('does not emit artui-change when the value stayed the same', async () => {
      const host = await mount(SINGLE, 'artui-slider');
      const changes = recordChanges(host);

      moveThumb(getInput(host), '40');

      expect(changes).toEqual([]);
    });
  });

  describe('range', () => {
    it('makes the host a group', async () => {
      const host = await mount(range(), 'artui-slider');

      expect(host).toHaveAttribute('role', 'group');
    });

    it('leaves each thumb to the native min and max', async () => {
      const host = await mount(range(), 'artui-slider');

      expect(getInput(host, 0)).not.toHaveAttribute('aria-valuemax');
    });

    it('stops the first thumb at the second when it is pushed past it', async () => {
      const host = await mount(range(), 'artui-slider');

      moveThumb(getInput(host, 0), '90');

      expect(getInput(host, 0)).toHaveValue('80');
    });

    it('hands the rest of the move to the second thumb', async () => {
      const host = await mount(range(), 'artui-slider');

      moveThumb(getInput(host, 0), '90');

      expect(getInput(host, 1)).toHaveValue('90');
    });

    it('moves focus to the second thumb when a key pushes the first past it', async () => {
      const host = await mount(range(), 'artui-slider');
      getInput(host, 0).focus();

      moveThumb(getInput(host, 0), '90');

      expect(getInput(host, 1)).toHaveFocus();
    });

    it('stops the second thumb at the first when it is pushed past it', async () => {
      const host = await mount(range(), 'artui-slider');

      moveThumb(getInput(host, 1), '10');

      expect(getInput(host, 1)).toHaveValue('20');
    });

    it('hands the rest of the move to the first thumb', async () => {
      const host = await mount(range(), 'artui-slider');

      moveThumb(getInput(host, 1), '10');

      expect(getInput(host, 0)).toHaveValue('10');
    });

    it('reports both thumbs in order in artui-change after a hand-over', async () => {
      const host = await mount(range(), 'artui-slider');
      const changes = recordChanges(host);

      moveThumb(getInput(host, 0), '90');

      expect(changes).toEqual([[80, 90]]);
    });

    it('fires input on the thumb that took over', async () => {
      const host = await mount(range(), 'artui-slider');
      const seen: string[] = [];
      getInput(host, 1).addEventListener('input', (event) => seen.push((event.target as HTMLInputElement).value));

      moveThumb(getInput(host, 0), '90');

      expect(seen).toEqual(['90']);
    });

    it('holds the thumb in place before listeners on its input run', async () => {
      const host = await mount(range(), 'artui-slider');
      const seen: string[] = [];
      getInput(host, 0).addEventListener('input', (event) => seen.push((event.target as HTMLInputElement).value));

      moveThumb(getInput(host, 0), '90');

      expect(seen).toEqual(['80']);
    });

    it('keeps moving the second thumb while a drag on the first goes on', async () => {
      const host = await mount(range(), 'artui-slider');
      startDrag(getInput(host, 0));
      moveThumb(getInput(host, 0), '90');

      moveThumb(getInput(host, 0), '95');

      expect(getInput(host, 1)).toHaveValue('95');
    });

    it('keeps the dragged thumb where the two met', async () => {
      const host = await mount(range(), 'artui-slider');
      startDrag(getInput(host, 0));
      moveThumb(getInput(host, 0), '90');

      moveThumb(getInput(host, 0), '95');

      expect(getInput(host, 0)).toHaveValue('80');
    });

    it('gives the move back when the drag returns past the meeting point', async () => {
      const host = await mount(range(), 'artui-slider');
      startDrag(getInput(host, 0));
      moveThumb(getInput(host, 0), '90');

      moveThumb(getInput(host, 0), '60');

      expect([getInput(host, 0).value, getInput(host, 1).value]).toEqual(['60', '80']);
    });

    it('moves focus to the thumb that took over during the drag', async () => {
      const host = await mount(range(), 'artui-slider');
      getInput(host, 0).focus();
      startDrag(getInput(host, 0));

      moveThumb(getInput(host, 0), '90');

      expect(getInput(host, 1)).toHaveFocus();
    });

    it('moves focus back when the drag returns past the meeting point', async () => {
      const host = await mount(range(), 'artui-slider');
      startDrag(getInput(host, 0));
      moveThumb(getInput(host, 0), '90');

      moveThumb(getInput(host, 0), '60');

      expect(getInput(host, 0)).toHaveFocus();
    });

    it('moves focus to the thumb that took over when the drag ends', async () => {
      const host = await mount(range(), 'artui-slider');
      getInput(host, 0).focus();
      startDrag(getInput(host, 0));
      moveThumb(getInput(host, 0), '90');

      endDrag();

      expect(getInput(host, 1)).toHaveFocus();
    });

    // Firefox ends its own drag the moment a script sets the dragged input's
    // value, which the hand-over does: the pointer has to carry the move on.
    it('follows the pointer after a hand-over when the browser has ended its drag', async () => {
      const host = await mount(range(), 'artui-slider');
      startDragAt(host, getInput(host, 0), 20);
      moveThumb(getInput(host, 0), '90');

      movePointer(95);

      expect(getInput(host, 1)).toHaveValue('95');
    });

    it('follows the pointer back past the meeting point when the browser has ended its drag', async () => {
      const host = await mount(range(), 'artui-slider');
      startDragAt(host, getInput(host, 0), 20);
      moveThumb(getInput(host, 0), '90');

      movePointer(60);

      expect([getInput(host, 0).value, getInput(host, 1).value]).toEqual(['60', '80']);
    });

    it('follows the pointer through the meeting point a second time', async () => {
      const host = await mount(range(), 'artui-slider');
      startDragAt(host, getInput(host, 0), 20);
      moveThumb(getInput(host, 0), '90');
      movePointer(60);

      movePointer(95);

      expect([getInput(host, 0).value, getInput(host, 1).value]).toEqual(['80', '95']);
    });

    it('leaves a drag that has not crossed the other thumb to the browser', async () => {
      const host = await mount(range(), 'artui-slider');
      startDragAt(host, getInput(host, 0), 20);

      movePointer(50);

      expect(getInput(host, 0)).toHaveValue('20');
    });

    it('stops following the pointer when the drag ends', async () => {
      const host = await mount(range(), 'artui-slider');
      startDragAt(host, getInput(host, 0), 20);
      moveThumb(getInput(host, 0), '90');
      endDrag();

      movePointer(95);

      expect(getInput(host, 1)).toHaveValue('90');
    });

    it('stops at a disabled thumb instead of handing over', async () => {
      const host = await mount(range('aria-label="Price range"', 'value="20"', 'value="80" disabled'), 'artui-slider');

      moveThumb(getInput(host, 0), '90');

      expect([getInput(host, 0).value, getInput(host, 1).value]).toEqual(['80', '80']);
    });

    it('exposes where the fill starts on the host', async () => {
      const host = await mount(range(), 'artui-slider');

      expect(host.style.getPropertyValue('--artui-slider-start')).toBe('0.2');
    });

    it('exposes where the fill ends on the host', async () => {
      const host = await mount(range(), 'artui-slider');

      expect(host.style.getPropertyValue('--artui-slider-end')).toBe('0.8');
    });
  });

  describe('controlled value', () => {
    it('applies the host value to the input', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="60">'), 'artui-slider');

      expect(getInput(host)).toHaveValue('60');
    });

    it('applies each host value to its input in a range', async () => {
      const host = await mount(range('aria-label="Price range" value="30 60"'), 'artui-slider');

      expect(getInput(host, 1)).toHaveValue('60');
    });

    it('puts the input back to the host value after a change', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="60">'), 'artui-slider');

      moveThumb(getInput(host), '70');

      expect(getInput(host)).toHaveValue('60');
    });

    it('still reports the value the user chose', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="60">'), 'artui-slider');
      const changes = recordChanges(host);

      moveThumb(getInput(host), '70');

      expect(changes).toEqual([[70]]);
    });

    it('keeps a value the page accepts during artui-change', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="60">'), 'artui-slider');
      host.addEventListener('artui-change', (event) =>
        host.setAttribute('value', (event as CustomEvent<{ value: number[] }>).detail.value.join(' ')),
      );

      moveThumb(getInput(host), '70');

      expect(getInput(host)).toHaveValue('70');
    });

    it('follows a new host value', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="60">'), 'artui-slider');

      host.setAttribute('value', '75');
      await flush();

      expect(getInput(host)).toHaveValue('75');
    });
  });

  describe('disabled', () => {
    it('disables the inputs of a disabled host', async () => {
      const host = await mount(range('aria-label="Price range" disabled'), 'artui-slider');

      expect(getInput(host, 1)).toBeDisabled();
    });

    it('enables the inputs again when the host is enabled', async () => {
      const host = await mount(range('aria-label="Price range" disabled'), 'artui-slider');

      host.removeAttribute('disabled');
      await flush();

      expect(getInput(host, 1)).toBeEnabled();
    });

    it('keeps a disabled attribute the page put on an input', async () => {
      const host = await mount(SINGLE.replace('aria-label', 'disabled aria-label'), 'artui-slider');

      expect(getInput(host)).toBeDisabled();
    });
  });

  describe('keyboard', () => {
    it('moves by large-step on PageUp', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="20">'), 'artui-slider');

      pressKey(getInput(host), 'PageUp');

      expect(getInput(host)).toHaveValue('60');
    });

    it('moves back by large-step on PageDown', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="20">'), 'artui-slider');

      pressKey(getInput(host), 'PageDown');

      expect(getInput(host)).toHaveValue('20');
    });

    it('stops at the maximum on PageUp', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="80">'), 'artui-slider');

      pressKey(getInput(host), 'PageUp');

      expect(getInput(host)).toHaveValue('100');
    });

    it('takes over PageUp from the browser with large-step', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="20">'), 'artui-slider');

      const event = pressKey(getInput(host), 'PageUp');

      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves PageUp to the browser without large-step', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      const event = pressKey(getInput(host), 'PageUp');

      expect(event.defaultPrevented).toBe(false);
    });

    it('fires change on the input after PageUp', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="20">'), 'artui-slider');
      const committed: string[] = [];
      getInput(host).addEventListener('change', (event) => committed.push((event.target as HTMLInputElement).value));

      pressKey(getInput(host), 'PageUp');

      expect(committed).toEqual(['60']);
    });

    it('stops the first thumb at the second on PageUp', async () => {
      const host = await mount(range('aria-label="Price range" large-step="70"'), 'artui-slider');

      pressKey(getInput(host, 0), 'PageUp');

      expect(getInput(host, 0)).toHaveValue('80');
    });

    it('ignores PageUp on a disabled slider', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider large-step="20" disabled>'), 'artui-slider');

      pressKey(getInput(host), 'PageUp');

      expect(getInput(host)).toHaveValue('40');
    });
  });

  describe('pressing the track of a range', () => {
    it('moves the nearest thumb to the press', async () => {
      const host = await mount(range(), 'artui-slider');

      pressRail(host, 70);

      expect(getInput(host, 1)).toHaveValue('70');
    });

    it('focuses the thumb it moved', async () => {
      const host = await mount(range(), 'artui-slider');

      pressRail(host, 10);

      expect(document.activeElement).toBe(getInput(host, 0));
    });

    it('emits artui-change for the press', async () => {
      const host = await mount(range(), 'artui-slider');
      const changes = recordChanges(host);

      pressRail(host, 10);

      expect(changes).toEqual([[10, 80]]);
    });

    it('ignores a press on a disabled range', async () => {
      const host = await mount(range('aria-label="Price range" disabled'), 'artui-slider');

      pressRail(host, 70);

      expect(getInput(host, 1)).toHaveValue('80');
    });
  });

  describe('show-values', () => {
    it('hides the value labels by default', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(getPart(host, 'min-label')).not.toBeVisible();
    });

    it('shows the value labels with show-values', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'min-label')).toBeVisible();
    });

    it('shows the minimum', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'min-label')).toHaveTextContent('0');
    });

    it('shows the maximum', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'max-label')).toHaveTextContent('100');
    });

    it('shows min-label in place of the minimum', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values min-label="Quiet">'), 'artui-slider');

      expect(getPart(host, 'min-label')).toHaveTextContent('Quiet');
    });

    it('shows the value over the thumb', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'value-end')).toHaveTextContent('40');
    });

    it('shows aria-valuetext over the thumb', async () => {
      const host = await mount(
        SINGLE.replace('<artui-slider>', '<artui-slider show-values>').replace('aria-label', 'aria-valuetext="40 percent" aria-label'),
        'artui-slider',
      );

      expect(getPart(host, 'value-end')).toHaveTextContent('40 percent');
    });

    it('updates the value label as the thumb moves', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      moveThumb(getInput(host), '70');

      expect(getPart(host, 'value-end')).toHaveTextContent('70');
    });

    it('shows the first thumb value of a range', async () => {
      const host = await mount(range('aria-label="Price range" show-values'), 'artui-slider');

      expect(getPart(host, 'value-start')).toHaveTextContent('20');
    });

    it('hides the start label of a single thumb', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'value-start')).not.toBeVisible();
    });

    it('hides the labels from assistive technology', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(getPart(host, 'value-end')).toHaveAttribute('aria-hidden', 'true');
    });

    it('keeps the inputs in the light DOM', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider show-values>'), 'artui-slider');

      expect(host.children).toHaveLength(1);
    });
  });

  describe('misuse in development', () => {
    it('accepts a named single thumb', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a named range', async () => {
      const host = await mount(range(), 'artui-slider');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a <label for> as the name', async () => {
      const host = await mount(
        '<label for="volume">Volume</label><artui-slider><input id="volume" type="range"></artui-slider>',
        'artui-slider',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a range input', async () => {
      const host = await mount('<artui-slider></artui-slider>', 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'It needs an <input type="range"> as a direct child.');
    });

    it('reports more than two range inputs', async () => {
      const host = await mount(
        range().replace('</artui-slider>', '<input type="range" aria-label="Third"></artui-slider>'),
        'artui-slider',
      );

      expect(host).toHaveAttribute(ERROR, 'It holds one <input type="range">, or two for a range, not 3.');
    });

    it('reports a single thumb without a name', async () => {
      const host = await mount('<artui-slider><input type="range"></artui-slider>', 'artui-slider');

      expect(host).toHaveAttribute(
        ERROR,
        'The range input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('reports a placeholder name', async () => {
      const host = await mount('<artui-slider><input type="range" aria-label="image"></artui-slider>', 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'The range input is named "image" by its aria-label, which says nothing. Write a name that says what it is for.');
    });

    it('reports a thumb aria-labelledby that resolves to nothing', async () => {
      const host = await mount(
        '<artui-slider><input type="range" aria-labelledby="missing"></artui-slider>',
        'artui-slider',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The range input has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it('reports a range thumb without a name', async () => {
      const host = await mount(range().replace(' aria-label="Maximum price"', ''), 'artui-slider');

      expect(host).toHaveAttribute(
        ERROR,
        'The second range input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('reports a range without a group name', async () => {
      const host = await mount(range(''), 'artui-slider');

      expect(host).toHaveAttribute(
        ERROR,
        'The <artui-slider> that groups the two range inputs has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('reports a group aria-labelledby that resolves to nothing', async () => {
      const host = await mount(range('aria-labelledby="missing"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'The <artui-slider> that groups the two range inputs has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.');
    });

    it('accepts a group aria-labelledby that resolves', async () => {
      const host = await mount(`<span id="price">Price</span>${range('aria-labelledby="price"')}`, 'artui-slider');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports range inputs on different scales', async () => {
      const host = await mount(range('aria-label="Price range"', 'value="20"', 'value="80" step="5"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'Both range inputs need the same min, max and step.');
    });

    it('reports a step of zero', async () => {
      const host = await mount(SINGLE.replace('step="1"', 'step="0"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'step="0" is invalid. Use a number above 0 and at most max - min (100), or "any".');
    });

    it('reports a step larger than the range', async () => {
      const host = await mount(SINGLE.replace('step="1"', 'step="200"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'step="200" is invalid. Use a number above 0 and at most max - min (100), or "any".');
    });

    it('accepts step="any"', async () => {
      const host = await mount(SINGLE.replace('step="1"', 'step="any"'), 'artui-slider');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an input value outside min and max', async () => {
      const host = await mount(SINGLE.replace('value="40"', 'value="150"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'The value 150 is outside min 0 and max 100. Use a value in that range.');
    });

    it('reports a host value outside min and max', async () => {
      const host = await mount(SINGLE.replace('<artui-slider>', '<artui-slider value="-5">'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'The value -5 is outside min 0 and max 100. Use a value in that range.');
    });

    it('reports a host value with the wrong count', async () => {
      const host = await mount(range('aria-label="Price range" value="10 50 90"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'value="10 50 90" needs two numbers separated by a space, one per range input.');
    });

    it('reports a first thumb above the second', async () => {
      const host = await mount(range('aria-label="Price range"', 'value="80"', 'value="20"'), 'artui-slider');

      expect(host).toHaveAttribute(ERROR, 'The first range input (80) is above the second (20). Put the lower value first.');
    });

    it('logs the WCAG criterion', async () => {
      await mount(range(''), 'artui-slider');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 1.3.1]: The <artui-slider> that groups the two range inputs has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('clears the report once the group is named', async () => {
      const host = await mount(range(''), 'artui-slider');

      host.setAttribute('aria-label', 'Price range');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an input that arrives without a name', async () => {
      const host = await mount(SINGLE, 'artui-slider');

      getInput(host).removeAttribute('aria-label');
      await flush();

      expect(host).toHaveAttribute(
        ERROR,
        'The range input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/slider/slider-element')).resolves.toBeDefined();
    });
  });
});
