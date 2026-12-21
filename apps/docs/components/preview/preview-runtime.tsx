'use client';

import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';

const InPreviewFrame = createContext(false);

/** True inside a preview frame, where a playground renders only its preview. */
export function useIsInPreviewFrame(): boolean {
  return useContext(InPreviewFrame);
}

// Open overlays sit in the top layer and do not make the page taller, so the frame has to
// make room for them itself.
const OVERLAYS = ':popover-open, dialog[open], artui-toaster > *';
const OVERLAY_MARGIN = 16;
const MODAL_MARGIN = 48;

function getNeededHeight(root: HTMLElement): number {
  // The root, not <body>: the body fills the frame to centre the root in it, so it can only
  // say how tall the frame already is.
  let height = root.offsetHeight;
  for (const overlay of document.querySelectorAll<HTMLElement>(OVERLAYS)) {
    const rect = overlay.getBoundingClientRect();
    if (rect.height === 0) continue;
    // A modal dialog centres itself in the frame, so its place depends on the height being
    // worked out here: give it its own height plus a margin on both sides.
    const isModal = overlay.matches('dialog:modal');
    const bottom = isModal
      ? rect.height + MODAL_MARGIN * 2
      : rect.bottom + window.scrollY + OVERLAY_MARGIN;
    height = Math.max(height, bottom);
  }
  return Math.ceil(height);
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

    let pending = 0;
    const fit = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        frame.style.blockSize = `${getNeededHeight(root)}px`;
      });
    };
    const followScheme = () => {
      document.documentElement.className = host.classList.contains('dark') ? 'dark' : 'light';
    };

    const resize = new ResizeObserver(fit);
    resize.observe(root);
    const overlays = new MutationObserver(fit);
    overlays.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'popover', 'hidden', 'data-open', 'aria-expanded'],
    });
    // toggle does not bubble; capture hears every popover and <details>.
    document.addEventListener('toggle', fit, true);
    document.addEventListener('transitionend', fit, true);
    const scheme = new MutationObserver(followScheme);
    scheme.observe(host, { attributes: true, attributeFilter: ['class'] });

    followScheme();
    fit();
    return () => {
      cancelAnimationFrame(pending);
      resize.disconnect();
      overlays.disconnect();
      scheme.disconnect();
      document.removeEventListener('toggle', fit, true);
      document.removeEventListener('transitionend', fit, true);
    };
  }, []);

  return (
    <InPreviewFrame.Provider value={true}>
      <div ref={rootRef}>{children}</div>
    </InPreviewFrame.Provider>
  );
}
