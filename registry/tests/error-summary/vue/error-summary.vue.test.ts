import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import ErrorSummary from '../../../components/error-summary/vue/error-summary.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

import type { ErrorSummaryError } from '../../../components/error-summary/vue/error-summary.vue';

const EMAIL_ERROR: ErrorSummaryError = { href: '#email', message: 'Enter your email address' };

function page(errors: ErrorSummaryError[] = [], props: Record<string, unknown> = {}) {
  return () =>
    h('form', { id: 'signup' }, [
      h(ErrorSummary, { heading: 'There is a problem', errors, ...props }),
      h('label', { for: 'email' }, 'Email address'),
      h('input', { id: 'email', name: 'email' }),
    ]);
}

function getHost(): HTMLElement {
  return document.querySelector('artui-error-summary') as HTMLElement;
}

describe('ErrorSummary (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  it('renders the heading as an h2', async () => {
    await mountVue(page());

    expect(screen.getByRole('heading', { level: 2, name: 'There is a problem' })).toBeInTheDocument();
  });

  it('renders the heading at heading-level', async () => {
    await mountVue(page([], { headingLevel: 3 }));

    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });

  it('renders each error as a link to its field', async () => {
    await mountVue(page([EMAIL_ERROR]));

    expect(screen.getByRole('link', { name: 'Enter your email address' })).toHaveAttribute('href', '#email');
  });

  it('passes for to the element', async () => {
    await mountVue(page([], { for: 'signup' }));

    expect(getHost()).toHaveAttribute('for', 'signup');
  });

  it('puts class on the host', async () => {
    await mountVue(page([], { class: 'page-errors' }));

    expect(getHost()).toHaveClass('page-errors');
  });

  it('renders a summary the element accepts', async () => {
    await mountVue(page([EMAIL_ERROR]));

    expect(getHost()).not.toHaveAttribute('data-artui-error');
  });

  it('takes focus when errors arrive', async () => {
    const errors = ref<ErrorSummaryError[]>([]);
    await mountVue(
      defineComponent({
        setup: () => () =>
          h('form', [h(ErrorSummary, { heading: 'There is a problem', errors: errors.value }), h('input', { id: 'email', 'aria-label': 'Email' })]),
      }),
    );

    errors.value = [EMAIL_ERROR];
    await nextTick();
    await flush();

    expect(document.activeElement).toBe(getHost());
  });

  it('hydrates without a warning', async () => {
    const { warnings } = await hydrateVue(page([EMAIL_ERROR]));

    expect(warnings).toEqual([]);
  });
});
