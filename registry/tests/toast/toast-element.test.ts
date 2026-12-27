import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toast } from '../../components/toast/toast-element';
import { flush, mount, nextFrame } from '../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../platform-shims';

import type { ToastAction, ToastOptions, ToastType } from '../../components/toast/toast-element';

const ERROR = 'data-artui-error';
const STATE = 'data-artui-toast-state';
const TOASTER = '<artui-toaster></artui-toaster>';

// Type-checked callers can't pass placeholders; these stand in for strings that arrive at runtime.
function dynamic(text: string): string {
  return text;
}

function stubReducedMotion(matches: boolean, onChange?: (listener: (event: { matches: boolean }) => void) => void): void {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => onChange?.(listener),
    removeEventListener: () => {},
  }));
}

function getRoot(): ShadowRoot {
  return document.querySelector('artui-toaster')!.shadowRoot!;
}

function getToasts(): HTMLElement[] {
  return [...getRoot().querySelectorAll<HTMLElement>('li')];
}

function getToast(): HTMLElement | null {
  return getRoot().querySelector<HTMLElement>('li');
}

function getButton(item: HTMLElement | null | undefined, name: 'action' | 'close'): HTMLElement {
  return item!.querySelector<HTMLElement>(`.artui-toast__${name}`)!;
}

function getVisibleCount(): number {
  return getRoot().querySelectorAll(`[${STATE}="visible"]`).length;
}

function pressAltT(init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 't', altKey: true, bubbles: true, ...init }));
}

describe('<artui-toaster>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    stubReducedMotion(false);
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    errorSpy.mockRestore();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  describe('structure', () => {
    it('holds a polite status region before any toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[role="status"]')).toHaveAttribute('aria-live', 'polite');
    });

    it('holds an assertive alert region before any toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[role="alert"]')).toHaveAttribute('aria-live', 'assertive');
    });

    it('opens its container in the top layer', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[popover]')).toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps its container open when the user clicks elsewhere', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[popover]')).toHaveAttribute('popover', 'manual');
    });

    it('exposes its container as a region', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[popover]')).toHaveAttribute('role', 'region');
    });

    it('names its region Notifications', async () => {
      await mount(TOASTER, 'artui-toaster');

      expect(getRoot().querySelector('[popover]')).toHaveAttribute('aria-label', 'Notifications');
    });

    it('adds nothing to the light DOM', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(host.childNodes).toHaveLength(0);
    });
  });

  describe('showing a toast', () => {
    it('adds a toaster to the page when there is none', () => {
      toast.info('Saved.');

      expect(document.querySelector('artui-toaster')).not.toBeNull();
    });

    it('uses the toaster already on the page', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(document.querySelectorAll('artui-toaster')).toHaveLength(1);
    });

    it('shows the title', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Profile saved.');

      expect(getToast()?.querySelector('.artui-toast__title')).toHaveTextContent('Profile saved.');
    });

    it('prefixes the title with its type in text, not colour alone', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.warning('Low disk space.');

      expect(getToast()?.querySelector('.artui-visually-hidden')).toHaveTextContent('Warning:');
    });

    it('shows the description', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Upload failed.', { description: 'Check your connection.' });

      expect(getToast()?.querySelector('.artui-toast__description')).toHaveTextContent('Check your connection.');
    });

    it('hides the icon from assistive technology', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getToast()?.querySelector('.artui-toast__icon')).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders the action as a button', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Item deleted.', { action: { label: 'Undo', onAction: () => {} } });

      expect(getToast()?.querySelector('button.artui-toast__action')).toHaveTextContent('Undo');
    });

    it('names the dismiss button', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getButton(getToast(), 'close')).toHaveAttribute('aria-label', 'Dismiss notification');
    });

    it('marks toast.success as a success toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.success('Saved.');

      expect(getToast()).toHaveClass('artui-toast--success');
    });

    it('marks toast.error as an error toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.error('Upload failed.', { duration: null });

      expect(getToast()).toHaveClass('artui-toast--error');
    });

    it('returns a handle that names the toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      const handle = toast.info('Saved.');

      expect(getToast()).toHaveAttribute('data-artui-toast-id', handle.id);
    });

    it('leaves focus where it was', async () => {
      await mount(`<button type="button">Save</button>${TOASTER}`, 'artui-toaster');
      const button = document.querySelector('button')!;
      button.focus();

      toast.info('Saved.');

      expect(document.activeElement).toBe(button);
    });
  });

  describe('styling hooks', () => {
    it('exposes the toast as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getToast()).toHaveAttribute('part', 'toast');
    });

    it('exposes the icon as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getToast()?.querySelector('.artui-toast__icon')).toHaveAttribute('part', 'icon');
    });

    it('exposes the title as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getToast()?.querySelector('.artui-toast__title')).toHaveAttribute('part', 'title');
    });

    it('exposes the description as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Upload failed.', { description: 'Check your connection.' });

      expect(getToast()?.querySelector('.artui-toast__description')).toHaveAttribute('part', 'description');
    });

    it('exposes the action button as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Item deleted.', { action: { label: 'Undo', onAction: () => {} } });

      expect(getButton(getToast(), 'action')).toHaveAttribute('part', 'action');
    });

    it('exposes the dismiss button as a part', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getButton(getToast(), 'close')).toHaveAttribute('part', 'close');
    });
  });

  describe('announcing', () => {
    // Some screen readers miss a message in a live region that was added in
    // the same task: they hear a region only once a frame has drawn it.
    it('holds back the first toast of a toaster added in the same task', async () => {
      vi.useFakeTimers();

      toast.info('Saved.');
      await Promise.resolve();

      expect(getRoot().querySelector('[role="status"]')?.textContent).toBe('');
    });

    it('announces the first toast of a new toaster once a frame has drawn it', async () => {
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersToNextFrame();
      // The task after the frame: a timer set inside a fake tick runs 1 ms later.
      vi.advanceTimersByTime(1);
      await Promise.resolve();

      expect(getRoot().querySelector('[role="status"]')).toHaveTextContent('Saved.');
    });

    // A hidden tab draws no frames.
    it('announces the first toast after a short wait where no frame is drawn', async () => {
      vi.stubGlobal('requestAnimationFrame', () => 0);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      toast.info('Saved.');

      vi.advanceTimersByTime(100);
      await Promise.resolve();

      expect(getRoot().querySelector('[role="status"]')).toHaveTextContent('Saved.');
    });

    it('announces an info toast politely', async () => {
      await mount(TOASTER, 'artui-toaster');
      await nextFrame();

      toast.info('Saved.');
      await flush();

      expect(getRoot().querySelector('[role="status"]')).toHaveTextContent('Saved.');
    });

    it('announces an error toast assertively', async () => {
      await mount(TOASTER, 'artui-toaster');
      await nextFrame();

      toast.error('Upload failed.', { duration: null });
      await flush();

      expect(getRoot().querySelector('[role="alert"]')).toHaveTextContent('Upload failed.');
    });

    it('announces the description after the title', async () => {
      await mount(TOASTER, 'artui-toaster');
      await nextFrame();

      toast.info('Upload failed', { description: 'Check your connection' });
      await flush();

      expect(getRoot().querySelector('[role="status"]')?.textContent).toBe('Upload failed. Check your connection.');
    });

    it('says when a toast has an action', async () => {
      await mount(TOASTER, 'artui-toaster');
      await nextFrame();

      toast.info('Item deleted.', { action: { label: 'Undo', onAction: () => {} } });
      await flush();

      expect(getRoot().querySelector('[role="status"]')?.textContent).toBe('Item deleted. Actions available.');
    });
  });

  describe('dismissing', () => {
    it('marks a toast as leaving when its close button is pressed', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');

      getButton(getToast(), 'close').click();

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('removes a leaving toast when its transition ends', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');
      const item = getToast()!;
      getButton(item, 'close').click();

      item.dispatchEvent(new Event('transitionend'));

      expect(getToast()).toBeNull();
    });

    it('removes a leaving toast even without a transition', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      getButton(getToast(), 'close').click();

      vi.advanceTimersByTime(300);

      expect(getToast()).toBeNull();
    });

    it('runs the action when its button is pressed', async () => {
      await mount(TOASTER, 'artui-toaster');
      const onAction = vi.fn();
      toast.info('Item deleted.', { action: { label: 'Undo', onAction } });

      getButton(getToast(), 'action').click();

      expect(onAction).toHaveBeenCalledWith();
    });

    it('dismisses the toast after its action runs', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Item deleted.', { action: { label: 'Undo', onAction: () => {} } });

      getButton(getToast(), 'action').click();

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('dismisses the focused toast on Escape', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');
      const close = getButton(getToast(), 'close');
      close.focus();

      close.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('keeps Escape inside the toast', async () => {
      await mount(TOASTER, 'artui-toaster');
      const onDocumentKeydown = vi.fn();
      document.addEventListener('keydown', onDocumentKeydown);
      toast.info('Saved.');

      getButton(getToast(), 'close').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }),
      );
      document.removeEventListener('keydown', onDocumentKeydown);

      expect(onDocumentKeydown).not.toHaveBeenCalled();
    });

    it('dismisses through the handle', async () => {
      await mount(TOASTER, 'artui-toaster');
      const handle = toast.info('Saved.');

      handle.dismiss();

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('resolves done once the toast is gone', async () => {
      await mount(TOASTER, 'artui-toaster');
      const handle = toast.info('Saved.');
      handle.dismiss();

      getToast()!.dispatchEvent(new Event('transitionend'));

      await expect(handle.done).resolves.toBeUndefined();
    });

    it('resolves done when the toaster leaves the page', async () => {
      const host = await mount(TOASTER, 'artui-toaster');
      const handle = toast.info('Saved.', { duration: null });

      host.remove();

      await expect(handle.done).resolves.toBeUndefined();
    });
  });

  describe('timing', () => {
    it('expires after 10 seconds by default', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersByTime(10_000);

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('is still visible just before it expires', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersByTime(9_999);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('takes its default from default-duration', async () => {
      await mount('<artui-toaster default-duration="2000"></artui-toaster>', 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersByTime(2_000);

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('keeps toasts until dismissed with default-duration="none"', async () => {
      await mount('<artui-toaster default-duration="none"></artui-toaster>', 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersByTime(60_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('keeps a toast with duration null', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.', { duration: null });

      vi.runAllTimers();

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('keeps a toast with an action for at least 10 seconds', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Item deleted.', { duration: 2_000, action: { label: 'Undo', onAction: () => {} } });

      vi.advanceTimersByTime(9_999);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('pauses while the pointer is over the toast', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      getToast()!.dispatchEvent(new PointerEvent('pointerenter'));

      vi.advanceTimersByTime(20_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('resumes with the time that was left when the pointer leaves', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.', { duration: 5_000 });
      vi.advanceTimersByTime(3_000);
      getToast()!.dispatchEvent(new PointerEvent('pointerenter'));
      vi.advanceTimersByTime(10_000);
      getToast()!.dispatchEvent(new PointerEvent('pointerleave'));

      vi.advanceTimersByTime(2_000);

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('pauses while focus is inside the toast', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      getButton(getToast(), 'close').focus();

      vi.advanceTimersByTime(20_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('stays paused while focus moves between the buttons of one toast', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Item deleted.', { duration: 10_000, action: { label: 'Undo', onAction: () => {} } });
      getButton(getToast(), 'action').focus();
      vi.advanceTimersByTime(5_000);
      getButton(getToast(), 'close').focus();

      vi.advanceTimersByTime(10_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('resumes once focus leaves the toast', async () => {
      await mount(`<button type="button">Save</button>${TOASTER}`, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      getButton(getToast(), 'close').focus();
      document.querySelector('button')!.focus();

      vi.advanceTimersByTime(10_000);

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('pauses while the page is hidden', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));

      vi.advanceTimersByTime(20_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('pauses when the user prefers reduced motion', async () => {
      stubReducedMotion(true);
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');

      vi.advanceTimersByTime(20_000);

      expect(getToast()).toHaveAttribute(STATE, 'visible');
    });

    it('resumes when the reduced-motion preference is turned off', async () => {
      let onChange: (event: { matches: boolean }) => void = () => {};
      stubReducedMotion(true, (listener) => {
        onChange = listener;
      });
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.');
      onChange({ matches: false });

      vi.advanceTimersByTime(10_000);

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });
  });

  describe('time left', () => {
    interface BarAnimation {
      from: string;
      duration: number;
      isCancelled: boolean;
    }

    let animations: BarAnimation[];

    // jsdom has no Web Animations API; this records what the bar is asked to do.
    beforeEach(() => {
      animations = [];
      Object.assign(HTMLElement.prototype, {
        animate(frames: Array<{ scale: string }>, options: { duration: number }) {
          animations.push({ from: frames[0]!.scale, duration: options.duration, isCancelled: false });
        },
        getAnimations: () =>
          animations
            .filter((animation) => !animation.isCancelled)
            .map((animation) => ({
              cancel: () => {
                animation.isCancelled = true;
              },
            })),
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    });

    function getBar(): HTMLElement | null {
      return getRoot().querySelector<HTMLElement>('[part="timer"]');
    }

    it('shrinks a bar over the duration of the toast', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.', { duration: 5_000 });

      expect(animations).toEqual([{ from: '1 1', duration: 5_000, isCancelled: false }]);
    });

    it('shows no bar on a toast that stays', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.', { duration: null });

      expect(getBar()).toBeNull();
    });

    it('hides the bar from assistive technology', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(getBar()!.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('stops the bar where it is while the timer is paused', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.', { duration: 10_000 });
      vi.advanceTimersByTime(4_000);

      getToast()!.dispatchEvent(new PointerEvent('pointerenter'));

      expect(animations[0]!.isCancelled).toBe(true);
      expect(getBar()!.style.scale).toBe('0.6 1');
    });

    it('goes on from there when the timer resumes', async () => {
      await mount(TOASTER, 'artui-toaster');
      vi.useFakeTimers();
      toast.info('Saved.', { duration: 10_000 });
      vi.advanceTimersByTime(4_000);
      getToast()!.dispatchEvent(new PointerEvent('pointerenter'));
      vi.advanceTimersByTime(30_000);

      getToast()!.dispatchEvent(new PointerEvent('pointerleave'));

      expect(animations.at(-1)).toEqual({ from: '0.6 1', duration: 6_000, isCancelled: false });
    });

    it('does not move the bar when the user prefers reduced motion', async () => {
      stubReducedMotion(true);
      await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.');

      expect(animations).toEqual([]);
    });
  });

  describe('max-visible', () => {
    it('collapses the oldest toast when max-visible is exceeded', async () => {
      await mount('<artui-toaster max-visible="2"></artui-toaster>', 'artui-toaster');

      toast.info('First', { duration: null });
      toast.info('Second', { duration: null });
      toast.info('Third', { duration: null });

      expect(getToasts()[0]).toHaveAttribute(STATE, 'leaving');
    });

    it('keeps max-visible toasts showing', async () => {
      await mount('<artui-toaster max-visible="2"></artui-toaster>', 'artui-toaster');

      toast.info('First', { duration: null });
      toast.info('Second', { duration: null });
      toast.info('Third', { duration: null });

      expect(getVisibleCount()).toBe(2);
    });

    it('shows every toast without max-visible', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.info('First', { duration: null });
      toast.info('Second', { duration: null });
      toast.info('Third', { duration: null });

      expect(getVisibleCount()).toBe(3);
    });

    it('collapses extra toasts when max-visible drops', async () => {
      const host = await mount(TOASTER, 'artui-toaster');
      toast.info('First', { duration: null });
      toast.info('Second', { duration: null });

      host.setAttribute('max-visible', '1');
      await flush();

      expect(getVisibleCount()).toBe(1);
    });
  });

  describe('keyboard', () => {
    it('moves focus to the action of the newest toast on Alt+T', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Item deleted.', { action: { label: 'Undo', onAction: () => {} } });

      pressAltT();

      expect(getRoot().activeElement).toBe(getButton(getToast(), 'action'));
    });

    it('moves focus to the close button on Alt+T when the toast has no action', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');

      pressAltT();

      expect(getRoot().activeElement).toBe(getButton(getToast(), 'close'));
    });

    it('prefers an assertive toast over a newer polite one on Alt+T', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.error('Upload failed.', { duration: null });
      toast.info('Saved.');

      pressAltT();

      expect(getRoot().activeElement).toBe(getButton(getToasts()[0], 'close'));
    });

    it('takes Alt+T by its key position where Option+T types another character', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');

      pressAltT({ key: '†', code: 'KeyT' });

      expect(getRoot().activeElement).toBe(getButton(getToast(), 'close'));
    });

    it('ignores Alt+Shift+T', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('Saved.');

      pressAltT({ shiftKey: true });

      expect(getRoot().activeElement).toBeNull();
    });

    it('returns focus to where it was when the focused toast goes', async () => {
      await mount(`<button type="button">Save</button>${TOASTER}`, 'artui-toaster');
      const save = document.querySelector('button')!;
      save.focus();
      toast.info('Saved.');
      const close = getButton(getToast(), 'close');
      close.focus();

      close.click();

      expect(document.activeElement).toBe(save);
    });

    it('moves focus to the next toast when the focused one goes', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.info('First', { duration: null });
      toast.info('Second', { duration: null });
      const close = getButton(getToasts()[0], 'close');
      close.focus();

      close.click();

      expect(getRoot().activeElement).toBe(getButton(getToasts()[1], 'close'));
    });

    it('leaves focus alone when it is outside the toast', async () => {
      await mount(`<button type="button">Other</button>${TOASTER}`, 'artui-toaster');
      const handle = toast.info('Saved.');
      const other = document.querySelector('button')!;
      other.focus();

      handle.dismiss();

      expect(document.activeElement).toBe(other);
    });

    it('returns focus past a toast that was shown from inside another toast', async () => {
      await mount(`<button type="button">Delete</button>${TOASTER}`, 'artui-toaster');
      const trigger = document.querySelector('button')!;
      trigger.focus();
      toast.info('Item deleted.', {
        action: { label: 'Undo', onAction: () => toast.info('Item restored.', { duration: null }) },
      });
      const undo = getButton(getToast(), 'action');
      undo.focus();
      undo.click();

      getRoot().querySelector<HTMLElement>(`[${STATE}="visible"] .artui-toast__close`)!.click();

      expect(document.activeElement).toBe(trigger);
    });
  });

  describe('misuse in development', () => {
    it('accepts a well-formed toast', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.info('Saved.', { action: { label: 'Undo', onAction: () => {} } });

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an empty title', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: dynamic('') });

      expect(host).toHaveAttribute(ERROR, 'Toast title "" is empty or a placeholder. Pass the message itself, such as "Profile saved."');
    });

    it('reports a whitespace title', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: dynamic(' ') });

      expect(host).toHaveAttribute(ERROR, 'Toast title " " is empty or a placeholder. Pass the message itself, such as "Profile saved."');
    });

    it('reports a placeholder title', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.success(dynamic('Image'));

      expect(host).toHaveAttribute(ERROR, 'Toast title "Image" is empty or a placeholder. Pass the message itself, such as "Profile saved."');
    });

    it('reports a missing title', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ type: 'info' } as ToastOptions);

      expect(host).toHaveAttribute(ERROR, 'Toast title "" is empty or a placeholder. Pass the message itself, such as "Profile saved."');
    });

    it('reports an unknown type', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Alert', type: 'danger' as ToastType });

      expect(host).toHaveAttribute(ERROR, 'type "danger" is not a toast type. Use info, success, warning or error.');
    });

    it('shows a toast of an unknown type as information', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Alert', type: 'danger' as ToastType });

      expect(getToast()).toHaveClass('artui-toast--info');
    });

    it('reports an empty action label', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Alert', action: { label: dynamic(''), onAction: () => {} } });

      expect(host).toHaveAttribute(ERROR, 'Action label "" is empty or a placeholder. Name what the button does, such as "Undo".');
    });

    it('reports a whitespace action label', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Alert', action: { label: dynamic(' '), onAction: () => {} } });

      expect(host).toHaveAttribute(ERROR, 'Action label " " is empty or a placeholder. Name what the button does, such as "Undo".');
    });

    it('reports an action without a label', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Done.', action: { onAction: () => {} } as ToastAction });

      expect(host).toHaveAttribute(ERROR, 'Action label "" is empty or a placeholder. Name what the button does, such as "Undo".');
    });

    it('reports an action without onAction', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.show({ title: 'Done.', action: { label: 'Undo' } as ToastAction });

      expect(host).toHaveAttribute(ERROR, 'The "Undo" action has no onAction function. Pass the function the button should run.');
    });

    it('still dismisses an action without onAction when it is pressed', async () => {
      await mount(TOASTER, 'artui-toaster');
      toast.show({ title: 'Done.', action: { label: 'Undo' } as ToastAction });

      getButton(getToast(), 'action').click();

      expect(getToast()).toHaveAttribute(STATE, 'leaving');
    });

    it('reports a short error toast without an action', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.error('Upload failed.', { duration: 3_000 });

      expect(host).toHaveAttribute(ERROR, 'An error toast without an action disappears after 3000 ms. Use duration: null, or 10000 ms or more, so everyone has time to read it.');
    });

    it('reports a short error toast from a short default-duration', async () => {
      const host = await mount('<artui-toaster default-duration="5000"></artui-toaster>', 'artui-toaster');

      toast.error('Upload failed.');

      expect(host).toHaveAttribute(ERROR, 'An error toast without an action disappears after 5000 ms. Use duration: null, or 10000 ms or more, so everyone has time to read it.');
    });

    it('reports a short duration asked for a toast with an action', async () => {
      const host = await mount(TOASTER, 'artui-toaster');

      toast.info('Item deleted.', { duration: 2_000, action: { label: 'Undo', onAction: () => {} } });

      expect(host).toHaveAttribute(ERROR, 'A toast with an action needs 10000 ms or more; 2000 ms was raised to 10000. Pass 10000 or more, or null to keep it until it is dismissed.');
    });

    it('logs the WCAG criterion', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.show({ title: dynamic('image') });

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-toaster> [WCAG 4.1.3]: Toast title "image" is empty or a placeholder. Pass the message itself, such as "Profile saved."',
      );
    });

    it('marks the misused toast for the overlay', async () => {
      await mount(TOASTER, 'artui-toaster');

      toast.show({ title: dynamic('image') });

      expect(getToast()).toHaveAttribute('data-artui-misused');
    });

    it('clears the report once the misused toast is gone', async () => {
      const host = await mount(TOASTER, 'artui-toaster');
      const handle = toast.show({ title: dynamic('image') });
      handle.dismiss();
      getToast()!.dispatchEvent(new Event('transitionend'));

      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a second toaster', async () => {
      const second = await mount(`${TOASTER}<artui-toaster id="second"></artui-toaster>`, '#second');

      expect(second).toHaveAttribute(ERROR, 'Only the first <artui-toaster> on a page shows toasts. Remove this one.');
    });

    it('reports a toaster inside a shadow root', async () => {
      const host = await mount('<div></div>', 'div');
      const toaster = document.createElement('artui-toaster');
      host.attachShadow({ mode: 'open' }).append(toaster);

      await flush();

      expect(toaster).toHaveAttribute(ERROR, 'It must be in the page itself, not in a shadow root, or toast.show() cannot find it.');
    });

    it('reports content inside the toaster', async () => {
      const host = await mount('<artui-toaster><p>Saved</p></artui-toaster>', 'artui-toaster');

      expect(host).toHaveAttribute(ERROR, 'It takes no content: toasts come from toast.show(). Remove what is inside it.');
    });

    it('reports an unknown position', async () => {
      const host = await mount('<artui-toaster position="middle"></artui-toaster>', 'artui-toaster');

      expect(host).toHaveAttribute(ERROR, 'position="middle" is not supported. Use top-left, top-center, top-right, bottom-left, bottom-center or bottom-right.');
    });

    it('accepts a supported position', async () => {
      const host = await mount('<artui-toaster position="bottom-right"></artui-toaster>', 'artui-toaster');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a max-visible that is not a whole count', async () => {
      const host = await mount('<artui-toaster max-visible="0"></artui-toaster>', 'artui-toaster');

      expect(host).toHaveAttribute(ERROR, 'max-visible="0" is not a whole number above 0. Use a count such as "3", or remove it to show every toast.');
    });

    it('reports a default-duration that is not a duration', async () => {
      const host = await mount('<artui-toaster default-duration="soon"></artui-toaster>', 'artui-toaster');

      expect(host).toHaveAttribute(ERROR, 'default-duration="soon" is not a duration. Use milliseconds such as "10000", or "none" to keep toasts until they are dismissed.');
    });

    it('accepts default-duration="none"', async () => {
      const host = await mount('<artui-toaster default-duration="none"></artui-toaster>', 'artui-toaster');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/toast/toast-element')).resolves.toBeDefined();
    });
  });
});
