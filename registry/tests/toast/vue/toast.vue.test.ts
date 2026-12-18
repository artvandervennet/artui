import { fireEvent, screen, within } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';

import { toast } from '../../../components/toast/toast-element';
import Toaster from '../../../components/toast/vue/toaster.vue';
import { nextFrame } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { VNode } from 'vue';
import type { MountedVueApp } from '../../vue-helpers';
import type { ToastOptions, ToastPosition } from '../../../components/toast/toast-element';
import type { ToasterProps } from '../../../components/toast/vue/toaster.vue';

// jsdom does not implement matchMedia, which the toaster reads when it connects.
function stubMatchMedia(matches: boolean): void {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  }));
}

/**
 * Mounts `content` with a Toaster after it, as an app puts the Toaster next
 * to its root view. The fake clock starts after mounting, because mountVue
 * waits on a real timer.
 */
async function mountToaster(props: ToasterProps = {}, content: () => VNode[] = () => []): Promise<MountedVueApp> {
  const mounted = await mountVue(() => [...content(), h(Toaster, props)]);
  // The toaster announces once a frame has drawn its live regions.
  await nextFrame();
  vi.useFakeTimers();
  return mounted;
}

function showButton(options: ToastOptions = { title: 'Test notification' }): VNode {
  return h('button', { type: 'button', onClick: () => toast.show(options) }, 'Show');
}

// The toaster renders toasts and live regions in its shadow root, out of reach of document queries.
function toasterRoot(): ShadowRoot {
  return (document.querySelector('artui-toaster') as HTMLElement).shadowRoot as ShadowRoot;
}

// Role queries inside the toaster's popover, which the platform shims show once it is open.
function inToaster() {
  return within(toasterRoot().querySelector<HTMLElement>('[popover]') as HTMLElement);
}

function closeButton(): HTMLElement {
  return inToaster().getByRole('button', { name: 'Dismiss notification' });
}

function toastItem(): HTMLElement | null {
  return toasterRoot().querySelector<HTMLElement>('[data-artui-toast-id]');
}

function pressAltT(key: string): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, altKey: true, bubbles: true }));
}

function pressEscapeOn(target: HTMLElement): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

const noop = (): void => {};
const SERVER_HTML =
  '<!--[--><span>app</span><artui-toaster position="bottom-right" max-visible="3" default-duration="none"></artui-toaster><!--]-->';

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  installPlatformShims();
  stubMatchMedia(false);
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('Toaster (Vue): attributes', () => {
  it('passes position to the element as an attribute', async () => {
    await mountToaster({ position: 'bottom-left' });

    expect(document.querySelector('artui-toaster')).toHaveAttribute('position', 'bottom-left');
  });

  it('passes maxVisible to the element as max-visible', async () => {
    await mountToaster({ maxVisible: 3 });

    expect(document.querySelector('artui-toaster')).toHaveAttribute('max-visible', '3');
  });

  it('leaves max-visible out when maxVisible is not finite', async () => {
    await mountToaster({ maxVisible: Infinity });

    expect(document.querySelector('artui-toaster')).not.toHaveAttribute('max-visible');
  });

  it('passes a null defaultDuration to the element as default-duration="none"', async () => {
    await mountToaster({ defaultDuration: null });

    expect(document.querySelector('artui-toaster')).toHaveAttribute('default-duration', 'none');
  });

  it('leaves default-duration out when defaultDuration is not set', async () => {
    await mountToaster();

    expect(document.querySelector('artui-toaster')).not.toHaveAttribute('default-duration');
  });

  it('updates the attribute when a prop changes', async () => {
    const position = ref<ToastPosition>('top-left');
    await mountVue(() => h(Toaster, { position: position.value }));

    position.value = 'bottom-center';
    await nextTick();

    expect(document.querySelector('artui-toaster')).toHaveAttribute('position', 'bottom-center');
  });

  it('shows toasts in the mounted toaster instead of adding one', async () => {
    await mountToaster();

    toast.info('Test notification');

    expect(document.querySelectorAll('artui-toaster')).toHaveLength(1);
  });

  it('keeps toasts until they are dismissed when defaultDuration is null', async () => {
    await mountToaster({ defaultDuration: null });
    toast.info('Test notification');

    vi.advanceTimersByTime(60_000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountToaster({ position: 'bottom-right', maxVisible: 3, defaultDuration: null });

    expect(warnings).toEqual([]);
  });
});

describe('Toaster (Vue) 4.1.3: live regions', () => {
  it('renders the polite live region on mount before any toast is shown', async () => {
    await mountToaster();

    expect(toasterRoot().querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it('renders the assertive live region on mount before any toast is shown', async () => {
    await mountToaster();

    expect(toasterRoot().querySelector('[aria-live="assertive"]')).toBeInTheDocument();
  });

  it('exposes the polite live region with role=status', async () => {
    await mountToaster();

    expect(toasterRoot().querySelector('[aria-live="polite"]')).toHaveAttribute('role', 'status');
  });

  it('exposes the assertive live region with role=alert', async () => {
    await mountToaster();

    expect(toasterRoot().querySelector('[aria-live="assertive"]')).toHaveAttribute('role', 'alert');
  });

  it('puts the live regions and toasts in a manual popover', async () => {
    await mountToaster();

    expect(toasterRoot().querySelector('.artui-toast-container')).toHaveAttribute('popover', 'manual');
  });

  it('announces info toasts through the polite live region', async () => {
    await mountToaster();

    toast.info('Test notification');
    await Promise.resolve();

    expect(toasterRoot().querySelector('[aria-live="polite"]')?.textContent).toContain('Test notification');
  });

  it('announces success toasts through the polite live region', async () => {
    await mountToaster();

    toast.success('Test notification');
    await Promise.resolve();

    expect(toasterRoot().querySelector('[aria-live="polite"]')?.textContent).toContain('Test notification');
  });

  it('announces warning toasts through the assertive live region', async () => {
    await mountToaster();

    toast.warning('Test notification');
    await Promise.resolve();

    expect(toasterRoot().querySelector('[aria-live="assertive"]')?.textContent).toContain('Test notification');
  });

  it('announces error toasts through the assertive live region', async () => {
    await mountToaster();

    toast.error('Test notification');
    await Promise.resolve();

    expect(toasterRoot().querySelector('[aria-live="assertive"]')?.textContent).toContain('Test notification');
  });

  it('keeps the live-region container in the DOM after a toast is dismissed', async () => {
    await mountToaster({}, () => [showButton()]);
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    fireEvent.click(closeButton());
    vi.runAllTimers();

    expect(toasterRoot().querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it('reports a second Toaster', async () => {
    await mountVue(() => [h(Toaster), h(Toaster)]);

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-toaster>: Only the first <artui-toaster> on a page shows toasts. Remove this one.',
    );
  });
});

describe('Toaster (Vue) 2.2.1: timing adjustable', () => {
  it('auto-dismisses after the configured duration with no pause condition', async () => {
    await mountToaster({ defaultDuration: 1000 });
    toast.show({ title: 'Test notification' });

    // Duration (1000 ms) plus the leaving removal (300 ms).
    vi.advanceTimersByTime(1400);

    expect(toastItem()).toBeNull();
  });

  it('pauses on pointerenter', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });

    toastItem()?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    vi.advanceTimersByTime(6000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('resumes on pointerleave', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });
    const item = toastItem() as HTMLElement;
    item.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    vi.advanceTimersByTime(6000);

    item.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    vi.runAllTimers();

    expect(toastItem()).toBeNull();
  });

  it('pauses on focusin', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });

    toastItem()?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(6000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('resumes on focusout', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });
    const item = toastItem() as HTMLElement;
    item.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(6000);

    item.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    vi.runAllTimers();

    expect(toastItem()).toBeNull();
  });

  it('pauses while document.visibilityState is hidden', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(6000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('resumes when the page is visible again', async () => {
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(6000);

    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.runAllTimers();

    expect(toastItem()).toBeNull();
  });

  it('pauses while prefers-reduced-motion is reduce', async () => {
    stubMatchMedia(true);
    await mountToaster({ defaultDuration: 5000 });
    toast.show({ title: 'Test notification' });

    vi.advanceTimersByTime(6000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('does not auto-dismiss when duration is null', async () => {
    await mountToaster();
    toast.show({ title: 'Test notification', duration: null });

    vi.runAllTimers();

    expect(toastItem()).toBeInTheDocument();
  });

  it('raises the duration to 10000 ms when the toast has an action', async () => {
    await mountToaster({ defaultDuration: 2000 });
    toast.show({ title: 'Test notification', duration: 2000, action: { label: 'Undo', onAction: noop } });

    vi.advanceTimersByTime(4000);

    expect(toastItem()).toBeInTheDocument();
  });

  it('reports an error toast without an action that goes in less than 10 s', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', type: 'error', duration: 3000 });

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-toaster> [WCAG 2.2.1]: An error toast without an action disappears after 3000 ms. Use duration: null, or 10000 ms or more, so everyone has time to read it.',
    );
  });

  it('dismisses the toast that holds focus on Esc', async () => {
    await mountToaster();
    toast.show({ title: 'Test notification', duration: null });
    const close = closeButton();
    close.focus();

    pressEscapeOn(close);
    vi.runAllTimers();

    expect(toastItem()).toBeNull();
  });

  it('always renders a close button', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', duration: null });

    expect(closeButton()).toBeInTheDocument();
  });

  it('dismisses the toast when the close button is clicked', async () => {
    await mountToaster();
    toast.show({ title: 'Test notification', duration: null });

    fireEvent.click(closeButton());
    vi.runAllTimers();

    expect(inToaster().queryByRole('button', { name: 'Dismiss notification' })).toBeNull();
  });
});

describe('Toaster (Vue) 2.1.1: keyboard accessible', () => {
  it('does not move focus to the toast when it shows', async () => {
    await mountToaster({}, () => [h('button', { type: 'button' }, 'Focused element'), showButton()]);
    screen.getByRole('button', { name: 'Focused element' }).focus();

    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Focused element' }));
  });

  it('moves focus into the newest assertive toast on Alt+T', async () => {
    await mountToaster();
    toast.show({ title: 'Test notification', type: 'error', duration: null });

    pressAltT('t');

    expect(toasterRoot().activeElement).toBe(toasterRoot().querySelector('.artui-toast__close'));
  });

  it('moves focus into the newest polite toast on Alt+T when no assertive toast is shown', async () => {
    await mountToaster();
    toast.show({ title: 'Test notification', type: 'info', duration: null });

    pressAltT('T');

    expect(toasterRoot().activeElement).toBe(toasterRoot().querySelector('.artui-toast__close'));
  });

  it('renders the action as a real <button>', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', duration: null, action: { label: 'Undo', onAction: noop } });

    expect(inToaster().getByRole('button', { name: 'Undo' }).tagName).toBe('BUTTON');
  });

  it('renders the close button as a real <button>', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', duration: null });

    expect(closeButton().tagName).toBe('BUTTON');
  });
});

describe('Toaster (Vue) 2.4.3: focus order', () => {
  // Real timers: userEvent's Tab waits on them.
  function page() {
    return () => [
      h('button', { type: 'button' }, 'First'),
      showButton({ title: 'Test notification' }),
      h('button', { type: 'button' }, 'Last'),
      h(Toaster, { defaultDuration: null }),
    ];
  }

  it('keeps the Tab order from the button before to the button that showed a toast', async () => {
    const user = userEvent.setup();
    await mountVue(page());
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    screen.getByRole('button', { name: 'First' }).focus();

    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show' }));
  });

  it('keeps the Tab order from the button that showed a toast to the next one', async () => {
    const user = userEvent.setup();
    await mountVue(page());
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    screen.getByRole('button', { name: 'Show' }).focus();

    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Last' }));
  });

  it('returns focus to the element that had it after a dismiss with the close button', async () => {
    await mountToaster({}, () => [showButton({ title: 'Test notification', duration: null })]);
    const show = screen.getByRole('button', { name: 'Show' });
    show.focus();
    fireEvent.click(show);
    closeButton().focus();

    fireEvent.click(closeButton());
    vi.runAllTimers();

    expect(document.activeElement).toBe(show);
  });

  it('returns focus to the element that had it after the action runs', async () => {
    await mountToaster({}, () => [
      showButton({ title: 'Test notification', duration: null, action: { label: 'Undo', onAction: noop } }),
    ]);
    const show = screen.getByRole('button', { name: 'Show' });
    show.focus();
    fireEvent.click(show);
    const action = inToaster().getByRole('button', { name: 'Undo' });
    action.focus();

    fireEvent.click(action);
    vi.runAllTimers();

    expect(document.activeElement).toBe(show);
  });

  it('returns focus to the element that had it after Esc', async () => {
    await mountToaster({}, () => [showButton({ title: 'Test notification', duration: null })]);
    const show = screen.getByRole('button', { name: 'Show' });
    show.focus();
    fireEvent.click(show);
    const close = closeButton();
    close.focus();

    pressEscapeOn(close);
    vi.runAllTimers();

    expect(document.activeElement).toBe(show);
  });

  it('does not take focus back when the user has moved it elsewhere', async () => {
    await mountToaster({}, () => [
      showButton({ title: 'Test notification', duration: null }),
      h('button', { type: 'button' }, 'Other'),
    ]);
    const show = screen.getByRole('button', { name: 'Show' });
    show.focus();
    fireEvent.click(show);
    const other = screen.getByRole('button', { name: 'Other' });
    other.focus();

    closeButton().click();
    vi.runAllTimers();

    expect(document.activeElement).toBe(other);
  });
});

describe('Toaster (Vue) 1.4.1: use of color', () => {
  it("prefixes the title with a visually hidden 'Success: ' for success", async () => {
    await mountToaster();

    toast.success('Test notification');

    expect(toasterRoot().querySelector('.artui-toast__title .artui-visually-hidden')?.textContent).toBe('Success: ');
  });

  it("prefixes the title with a visually hidden 'Error: ' for error", async () => {
    await mountToaster();

    toast.error('Test notification');

    expect(toasterRoot().querySelector('.artui-toast__title .artui-visually-hidden')?.textContent).toBe('Error: ');
  });

  it("prefixes the title with a visually hidden 'Warning: ' for warning", async () => {
    await mountToaster();

    toast.warning('Test notification');

    expect(toasterRoot().querySelector('.artui-toast__title .artui-visually-hidden')?.textContent).toBe('Warning: ');
  });

  it("prefixes the title with a visually hidden 'Information: ' for info", async () => {
    await mountToaster();

    toast.info('Test notification');

    expect(toasterRoot().querySelector('.artui-toast__title .artui-visually-hidden')?.textContent).toBe(
      'Information: ',
    );
  });

  it('hides the type icon from assistive technology', async () => {
    await mountToaster();

    toast.info('Test notification');

    expect(toasterRoot().querySelector('.artui-toast__icon')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Toaster (Vue) 2.4.7: focus visible', () => {
  it('gives the action button the class that carries its outline focus style', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', duration: null, action: { label: 'Undo', onAction: noop } });

    expect(inToaster().getByRole('button', { name: 'Undo' })).toHaveClass('artui-toast__action');
  });

  it('gives the close button the class that carries its outline focus style', async () => {
    await mountToaster();

    toast.show({ title: 'Test notification', duration: null });

    expect(closeButton()).toHaveClass('artui-toast__close');
  });
});

describe('Toaster (Vue): lifecycle', () => {
  it('removes the toast on ToastHandle.dismiss()', async () => {
    await mountToaster();
    const handle = toast.show({ title: 'Dismissable', duration: null });

    handle.dismiss();
    vi.runAllTimers();

    expect(toastItem()).toBeNull();
  });

  it('resolves ToastHandle.done on dismiss', async () => {
    await mountToaster();
    const handle = toast.show({ title: 'Dismissable', duration: null });

    handle.dismiss();
    vi.runAllTimers();

    await expect(handle.done).resolves.toBeUndefined();
  });

  it('resolves ToastHandle.done when the toast expires', async () => {
    await mountToaster({ defaultDuration: 50 });
    const handle = toast.show({ title: 'Expiring', duration: 50 });

    vi.runAllTimers();

    await expect(handle.done).resolves.toBeUndefined();
  });

  it('dismisses the oldest toasts when maxVisible is exceeded', async () => {
    await mountToaster({ maxVisible: 3 });

    toast.info('First', { duration: null });
    toast.info('Second', { duration: null });
    toast.info('Third', { duration: null });
    toast.info('Fourth', { duration: null });
    vi.runAllTimers();

    expect(toasterRoot().querySelectorAll("[data-artui-toast-state='visible']")).toHaveLength(3);
  });

  it('unmounts with a toast in flight without an error', async () => {
    const isShown = ref(true);
    await mountVue(() => (isShown.value ? h(Toaster) : null));
    vi.useFakeTimers();
    toast.info('In flight');

    isShown.value = false;
    await nextTick();
    vi.runAllTimers();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("forces type 'success' in the toast.success shortcut", async () => {
    await mountToaster();

    toast.success('Shortcut title');

    expect(toastItem()).toHaveClass('artui-toast--success');
  });

  it("forces type 'error' in the toast.error shortcut", async () => {
    await mountToaster();

    toast.error('Shortcut title');

    expect(toastItem()).toHaveClass('artui-toast--error');
  });
});

describe('Toaster (Vue): server rendering', () => {
  function page(props: ToasterProps) {
    return () => [h('span', 'app'), h(Toaster, props)];
  }

  // The same string as toast.vue.server.test.ts, which renders the SSR build.
  it('renders the toaster with its props as attributes into the server HTML', async () => {
    const html = await renderVueToString(page({ position: 'bottom-right', maxVisible: 3, defaultDuration: null }));

    expect(html).toBe(SERVER_HTML);
  });

  it('hydrates a toaster with every attribute without a mismatch', async () => {
    const { warnings } = await hydrateVue(page({ position: 'bottom-right', maxVisible: 3, defaultDuration: null }));

    expect(warnings).toEqual([]);
  });

  it('hydrates a bare toaster without a mismatch', async () => {
    const { warnings } = await hydrateVue(page({}));

    expect(warnings).toEqual([]);
  });

  // Vue does not compare the host's own attributes while hydrating, so this
  // shows it adopted the server node and keeps it in step.
  it('updates the hydrated toaster when a prop changes', async () => {
    const position = ref<ToastPosition>('bottom-right');
    await hydrateVue(() => h(Toaster, { position: position.value }));

    position.value = 'top-left';
    await nextTick();

    expect(document.querySelector('artui-toaster')).toHaveAttribute('position', 'top-left');
  });

  it('hydrates without a console error', async () => {
    await hydrateVue(page({ maxVisible: 3 }));

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('shows a toast in the hydrated toaster', async () => {
    await hydrateVue(page({ maxVisible: 3 }));

    toast.info('Test notification');

    expect(toastItem()).toBeInTheDocument();
  });
});
