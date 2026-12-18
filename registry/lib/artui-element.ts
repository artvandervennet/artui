/**
 * Base class for every artui custom element.
 *
 * It owns the parts of the lifecycle that are the same everywhere: waiting
 * until children are parsed, re-running when the element's subtree or
 * attributes change, removing listeners on disconnect and reporting misuse.
 * A subclass only says what to wire up (`sync`), what counts as misuse
 * (`validate`) and which events it listens to (`listen`).
 */

import { reportProblem } from './dev-report';

import type { Problem } from './dev-report';

/** `HTMLElement` in a browser, an empty class where there is no DOM (SSR). */
const ServerSafeHTMLElement: typeof HTMLElement =
  typeof HTMLElement === 'undefined' ? (class {} as typeof HTMLElement) : HTMLElement;

export abstract class ArtuiElement extends ServerSafeHTMLElement {
  #observer: MutationObserver | null = null;
  #listeners: AbortController | null = null;
  #isUpdateQueued = false;

  connectedCallback(): void {
    this.#listeners = new AbortController();
    this.listen(this.#listeners.signal);

    this.#observer = new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { attributes: true, characterData: true, childList: true, subtree: true });

    // The parser calls connectedCallback before it has seen the children.
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.requestUpdate(), {
        once: true,
        signal: this.#listeners.signal,
      });
    } else {
      this.requestUpdate();
    }
  }

  disconnectedCallback(): void {
    this.#listeners?.abort();
    this.#listeners = null;
    this.#observer?.disconnect();
    this.#observer = null;
  }

  /** Runs `sync` and `validate` once, after the current task's DOM changes. */
  protected requestUpdate(): void {
    if (this.#isUpdateQueued) return;
    this.#isUpdateQueued = true;
    queueMicrotask(() => {
      this.#isUpdateQueued = false;
      if (!this.isConnected) return;
      this.update();
    });
  }

  /** Runs `sync` and `validate` right now. */
  protected update(): void {
    this.sync();
    reportProblem(this, this.validate());
    // Drop the mutations `sync` caused itself, or it would re-trigger forever.
    this.#observer?.takeRecords();
  }

  /** Dispatches a bubbling custom event from the host. */
  protected emit<T>(type: string, detail: T): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  /** Bring attributes and state of the subtree in line. Must be idempotent. */
  protected abstract sync(): void;

  /** Describe the misuse, or return null when the element is used correctly. */
  protected validate(): Problem | null {
    return null;
  }

  /** Add event listeners. Pass `signal` so they are removed on disconnect. */
  protected listen(_signal: AbortSignal): void {}
}

/** Registers `tag` unless a copy of the element is already on the page. */
export function defineElement(tag: string, element: CustomElementConstructor): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(tag, element);
}
