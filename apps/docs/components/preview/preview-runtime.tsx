'use client';

import type { ToastHandle, ToastOptions } from '@artui/registry';
import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { PREVIEW_TOAST_EVENT, type PreviewToastDetail } from '@/components/preview/preview-toasts';

const InPreviewFrame = createContext(false);

/** True inside a preview frame, where a playground renders only its preview. */
export function useIsInPreviewFrame(): boolean {
  return useContext(InPreviewFrame);
}

// Open overlays sit in the top layer and do not make the page taller, so the frame has to
// make room for them itself.
const OVERLAYS = ':popover-open, dialog[open]';
const OVERLAY_MARGIN = 16;
const MODAL_MARGIN = 48;

/** The document and every open shadow root in it: several components keep their popup there. */
function getRoots(): (Document | ShadowRoot)[] {
  const roots: (Document | ShadowRoot)[] = [document];
  for (const element of document.querySelectorAll('*')) {
    if (element.shadowRoot) roots.push(element.shadowRoot);
  }
  return roots;
}

function getOpenOverlays(roots: (Document | ShadowRoot)[]): HTMLElement[] {
  return roots
    .flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>(OVERLAYS),
      // Select keeps its list in its shadow root and marks itself open, without a popover.
      ...(root instanceof ShadowRoot && root.host.hasAttribute('data-open')
        ? root.querySelectorAll<HTMLElement>('[role="listbox"]')
        : []),
    ])
    .filter((overlay) => overlay.getBoundingClientRect().height > 0);
}

function getNeededHeight(root: HTMLElement, overlays: HTMLElement[]): number {
  // The root, not <body>: the body fills the frame, so it can only say how tall the frame
  // already is.
  let height = root.getBoundingClientRect().top + window.scrollY + root.offsetHeight;
  for (const overlay of overlays) {
    const rect = overlay.getBoundingClientRect();
    // A popup the frame is too short for is clamped and scrolls: its content says how tall it
    // wants to be.
    const fullHeight = Math.max(rect.height, overlay.scrollHeight);
    height = Math.max(height, rect.top + window.scrollY + fullHeight + OVERLAY_MARGIN);
    // A menu that a script cut short for lack of room, on the side its own placement chose:
    // only more room lifts the limit, wherever the menu sits now.
    if (overlay.style.maxHeight !== '') {
      height = Math.max(height, window.innerHeight + overlay.scrollHeight - overlay.clientHeight);
    }
    // A centred modal moves as the frame grows, so its place says nothing: give it its own
    // height plus a margin on both sides.
    if (overlay.matches('dialog:modal')) height = Math.max(height, fullHeight + MODAL_MARGIN * 2);
  }
  return Math.ceil(height);
}

const TOASTER_ATTRIBUTES = ['position', 'max-visible', 'default-duration'];

/** Toasts of this frame show on the docs page around it, which has the room a toast needs. */
function sendToastsToTop(): void {
  customElements.whenDefined('artui-toaster').then((Toaster) => {
    Toaster.prototype.show = function show(this: HTMLElement, options: ToastOptions): ToastHandle {
      const detail: PreviewToastDetail = {
        options,
        attributes: Object.fromEntries(
          TOASTER_ATTRIBUTES.map((name) => [name, this.getAttribute(name)]),
        ),
      };
      window.parent.document.dispatchEvent(new CustomEvent(PREVIEW_TOAST_EVENT, { detail }));
      if (!detail.handle) throw new Error('The docs page did not show the toast.');
      return detail.handle;
    };
  });
}

/** A link to another page opens in the docs window, not inside the frame. */
function sendLinkToTop(event: MouseEvent): void {
  const link = event
    .composedPath()
    .find(
      (node): node is HTMLAnchorElement =>
        node instanceof HTMLAnchorElement && node.hasAttribute('href'),
    );
  if (!link || link.target) return;
  const isSamePage = link.origin === location.origin && link.pathname === location.pathname;
  if (!isSamePage) link.target = '_top';
}

/**
 * Runs inside a preview frame: keeps the frame as tall as its content and in the scheme of the
 * docs page around it. The frame is same-origin, so it reads and sizes its own <iframe>.
 */
export function PreviewRuntime({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = window.frameElement as HTMLIFrameElement | null;
    const root = rootRef.current;
    if (!frame || !root) return;
    const host = window.parent.document.documentElement;
    const { body } = document;

    // "This page" in a demo means the docs page the reader is on, not the frame's own address.
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    const pageUrl = new URL(window.parent.location.href);
    pageUrl.hash = '';
    canonical.href = pageUrl.href;
    document.head.append(canonical);

    const controller = new AbortController();
    const { signal } = controller;
    const watchedRoots = new WeakSet<ShadowRoot>();
    const mutations = new MutationObserver(() => fit());
    const sizes = new ResizeObserver(() => fit());
    sizes.observe(root);

    // A demo about scrolling asks for a frame of a fixed height that scrolls inside.
    const fixedHeight =
      root.querySelector<HTMLElement>('[data-preview-height]')?.dataset.previewHeight;

    let isPinned = false;
    let pending = 0;
    const measure = () => {
      if (fixedHeight) {
        frame.style.blockSize = `${fixedHeight}px`;
        return;
      }
      const roots = getRoots();
      for (const shadow of roots) {
        if (shadow instanceof Document || watchedRoots.has(shadow)) continue;
        watchedRoots.add(shadow);
        mutations.observe(shadow, { subtree: true, childList: true, attributes: true });
        // toggle neither bubbles nor leaves a shadow root.
        shadow.addEventListener('toggle', fit, { capture: true, signal });
      }
      const overlays = getOpenOverlays(roots);
      // A clamped popup grows once the frame does: measure again when it has.
      for (const overlay of overlays) sizes.observe(overlay);

      // The demo sits in the middle of a frame that is taller than it. It must not move down
      // when the frame grows for a popup, so it is held where it was while one is open.
      if (overlays.length > 0 && !isPinned) {
        body.style.paddingBlockStart = `${root.getBoundingClientRect().top + window.scrollY}px`;
        body.style.alignContent = 'start';
        isPinned = true;
      } else if (overlays.length === 0 && isPinned) {
        body.style.paddingBlockStart = '';
        body.style.alignContent = '';
        isPinned = false;
      }
      const height = isPinned ? getNeededHeight(root, overlays) : Math.ceil(root.offsetHeight);
      frame.style.blockSize = `${height}px`;
    };
    // A timer, not an animation frame: Safari holds the animation frames of a frame that is
    // scrolled out of view, and the frame would keep a stale height until the reader reached it.
    function fit() {
      window.clearTimeout(pending);
      pending = window.setTimeout(measure);
    }
    const followScheme = () => {
      document.documentElement.className = host.classList.contains('dark') ? 'dark' : 'light';
    };

    mutations.observe(body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'popover', 'hidden', 'data-open', 'aria-expanded'],
    });
    // toggle does not bubble; capture hears every popover and <details>.
    document.addEventListener('toggle', fit, { capture: true, signal });
    document.addEventListener('transitionend', fit, { capture: true, signal });
    // A popup places itself again when the frame has grown.
    window.addEventListener('resize', fit, { signal });
    document.addEventListener('click', sendLinkToTop, { capture: true, signal });
    const scheme = new MutationObserver(followScheme);
    scheme.observe(host, { attributes: true, attributeFilter: ['class'] });

    sendToastsToTop();
    followScheme();
    fit();
    return () => {
      window.clearTimeout(pending);
      controller.abort();
      sizes.disconnect();
      mutations.disconnect();
      scheme.disconnect();
      canonical.remove();
    };
  }, []);

  return (
    <InPreviewFrame.Provider value={true}>
      {/* data-preview-root: the layout's inline script sizes the frame by it before this runs. */}
      <div ref={rootRef} data-preview-root="">
        {children}
      </div>
    </InPreviewFrame.Provider>
  );
}
