/**
 * The expiry timers of the toaster's toasts. A timer pauses while its toast
 * is hovered or holds focus, and every timer pauses while the page is hidden
 * or the user prefers reduced motion, so nobody loses a toast they are still
 * reading (WCAG 2.2.1). A paused timer resumes with the time it had left.
 */

type PauseReason = 'hover' | 'focus';

/** Where a timer stands each time it starts, pauses, resumes or stops. */
export interface TimerState {
  /** The part of the duration that is left, from 1 to 0. */
  share: number;
  /** Milliseconds left before the toast expires. */
  remaining: number;
  isRunning: boolean;
}

interface Timer {
  duration: number;
  /** Milliseconds left before the toast expires. */
  remaining: number;
  startedAt: number;
  timeout: ReturnType<typeof setTimeout> | null;
  pauseReasons: Set<PauseReason>;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** One expiry timer per toast, keyed by whatever the toaster tracks a toast by. */
export class ToastTimers<K> {
  readonly #timers = new Map<K, Timer>();
  readonly #onExpire: (key: K) => void;
  readonly #onChange: (key: K, state: TimerState) => void;
  #isPageHidden = false;
  #prefersReducedMotion = false;

  constructor(onExpire: (key: K) => void, onChange: (key: K, state: TimerState) => void) {
    this.#onExpire = onExpire;
    this.#onChange = onChange;
  }

  /** Follows page visibility and the reduced-motion preference until `signal` aborts. */
  listen(signal: AbortSignal): void {
    this.#isPageHidden = document.visibilityState === 'hidden';
    document.addEventListener(
      'visibilitychange',
      () => {
        this.#isPageHidden = document.visibilityState === 'hidden';
        this.#refreshAll();
      },
      { signal },
    );

    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    this.#prefersReducedMotion = reducedMotion.matches;
    reducedMotion.addEventListener(
      'change',
      (event) => {
        this.#prefersReducedMotion = event.matches;
        this.#refreshAll();
      },
      { signal },
    );
  }

  /** Starts the timer of a new toast. A null duration never expires. */
  start(key: K, duration: number | null): void {
    if (duration === null) return;
    const timer: Timer = { duration, remaining: duration, startedAt: 0, timeout: null, pauseReasons: new Set() };
    this.#timers.set(key, timer);
    this.#run(key, timer);
  }

  /** Pauses or resumes the timer of one toast for `reason`. */
  setPaused(key: K, reason: PauseReason, isPaused: boolean): void {
    const timer = this.#timers.get(key);
    if (!timer) return;
    if (isPaused) timer.pauseReasons.add(reason);
    else timer.pauseReasons.delete(reason);
    this.#refresh(key, timer);
  }

  /** Stops the timer of a toast for good, because the toast is going. */
  cancel(key: K): void {
    const timer = this.#timers.get(key);
    if (timer) this.#stop(key, timer);
    this.#timers.delete(key);
  }

  #refreshAll(): void {
    for (const [key, timer] of this.#timers) this.#refresh(key, timer);
  }

  #refresh(key: K, timer: Timer): void {
    if (this.#isPaused(timer)) this.#stop(key, timer);
    else this.#run(key, timer);
  }

  #isPaused(timer: Timer): boolean {
    return timer.pauseReasons.size > 0 || this.#isPageHidden || this.#prefersReducedMotion;
  }

  #stop(key: K, timer: Timer): void {
    if (timer.timeout === null) return;
    clearTimeout(timer.timeout);
    timer.timeout = null;
    timer.remaining = Math.max(0, timer.remaining - (performance.now() - timer.startedAt));
    this.#report(key, timer);
  }

  #run(key: K, timer: Timer): void {
    if (timer.timeout !== null || this.#isPaused(timer)) return;
    timer.startedAt = performance.now();
    timer.timeout = setTimeout(() => {
      timer.timeout = null;
      this.#onExpire(key);
    }, timer.remaining);
    this.#report(key, timer);
  }

  #report(key: K, timer: Timer): void {
    this.#onChange(key, {
      share: timer.duration > 0 ? timer.remaining / timer.duration : 0,
      remaining: timer.remaining,
      isRunning: timer.timeout !== null,
    });
  }
}
