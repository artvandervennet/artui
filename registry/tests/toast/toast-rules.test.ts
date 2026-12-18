import { afterEach, describe, expect, it } from 'vitest';

import {
  getDefaultDuration,
  getMaxVisible,
  getToasterProblem,
  resolveToast,
  toDefaultDurationAttribute,
  toMaxVisibleAttribute,
} from '../../components/toast/toast-rules';

const UNDO = { label: 'Undo', onAction: () => {} };

function createToaster(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('resolveToast', () => {
  it('raises a short default-duration for a toast with an action', () => {
    const resolved = resolveToast({ title: 'Item deleted.', action: UNDO }, 5_000);

    expect(resolved.duration).toBe(10_000);
  });

  it('does not report a short default-duration it raised for a toast with an action', () => {
    const resolved = resolveToast({ title: 'Item deleted.', action: UNDO }, 5_000);

    expect(resolved.problem).toBeNull();
  });

  it('accepts a toast with an action that stays until dismissed', () => {
    const resolved = resolveToast({ title: 'Item deleted.', duration: null, action: UNDO }, 10_000);

    expect(resolved.problem).toBeNull();
  });

  it('accepts an error toast that stays exactly 10000 ms', () => {
    const resolved = resolveToast({ title: 'Upload failed.', type: 'error', duration: 10_000 }, 10_000);

    expect(resolved.problem).toBeNull();
  });

  it('does not report a short warning toast', () => {
    const resolved = resolveToast({ title: 'Low disk space.', type: 'warning', duration: 3_000 }, 10_000);

    expect(resolved.problem).toBeNull();
  });

  it('reports the action rule, not the error rule, for a short error toast with an action', () => {
    const resolved = resolveToast({ title: 'Upload failed.', type: 'error', duration: 3_000, action: UNDO }, 10_000);

    expect(resolved.problem?.message).toBe(
      'A toast with an action needs 10000 ms or more; 3000 ms was raised to 10000. Pass 10000 or more, or null to keep it until it is dismissed.',
    );
  });

  it('reports a placeholder title before an unknown type', () => {
    const resolved = resolveToast({ title: '', type: 'danger' }, 10_000);

    expect(resolved.problem?.message).toBe(
      'Toast title "" is empty or a placeholder. Pass the message itself, such as "Profile saved."',
    );
  });

  it('reports an unknown type before a placeholder action label', () => {
    const resolved = resolveToast({ title: 'Saved.', type: 'danger', action: { ...UNDO, label: '' } }, 10_000);

    expect(resolved.problem?.message).toBe('type "danger" is not a toast type. Use info, success, warning or error.');
  });

  it('cites WCAG 4.1.2 for a placeholder action label', () => {
    const resolved = resolveToast({ title: 'Saved.', action: { ...UNDO, label: '' } }, 10_000);

    expect(resolved.problem?.wcag).toBe('4.1.2');
  });

  it('cites WCAG 2.2.1 for a short duration asked for a toast with an action', () => {
    const resolved = resolveToast({ title: 'Item deleted.', duration: 2_000, action: UNDO }, 10_000);

    expect(resolved.problem?.wcag).toBe('2.2.1');
  });

  it('cites WCAG 2.2.1 for a short error toast without an action', () => {
    const resolved = resolveToast({ title: 'Upload failed.', type: 'error', duration: 3_000 }, 10_000);

    expect(resolved.problem?.wcag).toBe('2.2.1');
  });

  it('reads a description that is not a string as no description', () => {
    const resolved = resolveToast({ title: 'Saved.', description: 42 }, 10_000);

    expect(resolved.description).toBe('');
  });
});

describe('getDefaultDuration', () => {
  it('falls back to 10000 ms for a negative default-duration', () => {
    const toaster = createToaster('<artui-toaster default-duration="-1"></artui-toaster>');

    expect(getDefaultDuration(toaster)).toBe(10_000);
  });
});

describe('getMaxVisible', () => {
  it('sets no limit for a max-visible that is not a whole count', () => {
    const toaster = createToaster('<artui-toaster max-visible="2.5"></artui-toaster>');

    expect(getMaxVisible(toaster)).toBe(Infinity);
  });
});

describe('toDefaultDurationAttribute', () => {
  it('writes null as "none", which keeps toasts until they are dismissed', () => {
    const attribute = toDefaultDurationAttribute(null);

    expect(attribute).toBe('none');
  });

  it('writes a duration in milliseconds', () => {
    const attribute = toDefaultDurationAttribute(8_000);

    expect(attribute).toBe('8000');
  });

  it('leaves the attribute off when no duration is given', () => {
    const attribute = toDefaultDurationAttribute(undefined);

    expect(attribute).toBeUndefined();
  });
});

describe('toMaxVisibleAttribute', () => {
  it('writes a count', () => {
    const attribute = toMaxVisibleAttribute(3);

    expect(attribute).toBe('3');
  });

  it('leaves the attribute off for a count that is not a finite number', () => {
    const attribute = toMaxVisibleAttribute(Number.NaN);

    expect(attribute).toBeUndefined();
  });

  it('leaves the attribute off when no count is given', () => {
    const attribute = toMaxVisibleAttribute(undefined);

    expect(attribute).toBeUndefined();
  });
});

describe('getToasterProblem', () => {
  it('reports text inside the toaster', () => {
    const toaster = createToaster('<artui-toaster>Saved</artui-toaster>');

    expect(getToasterProblem(toaster)?.message).toBe(
      'It takes no content: toasts come from toast.show(). Remove what is inside it.',
    );
  });

  it('accepts whitespace inside the toaster', () => {
    const toaster = createToaster('<artui-toaster>\n  </artui-toaster>');

    expect(getToasterProblem(toaster)).toBeNull();
  });

  it('reports a max-visible that is not a whole number', () => {
    const toaster = createToaster('<artui-toaster max-visible="2.5"></artui-toaster>');

    expect(getToasterProblem(toaster)?.message).toBe(
      'max-visible="2.5" is not a whole number above 0. Use a count such as "3", or remove it to show every toast.',
    );
  });

  it('reports a negative default-duration', () => {
    const toaster = createToaster('<artui-toaster default-duration="-1"></artui-toaster>');

    expect(getToasterProblem(toaster)?.message).toBe(
      'default-duration="-1" is not a duration. Use milliseconds such as "10000", or "none" to keep toasts until they are dismissed.',
    );
  });

  it('reports a blank default-duration', () => {
    const toaster = createToaster('<artui-toaster default-duration=" "></artui-toaster>');

    expect(getToasterProblem(toaster)?.message).toBe(
      'default-duration=" " is not a duration. Use milliseconds such as "10000", or "none" to keep toasts until they are dismissed.',
    );
  });
});
