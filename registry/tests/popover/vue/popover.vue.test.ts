import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Popover from '../../../components/popover/vue/popover.vue';
import PopoverTrigger from '../../../components/popover/vue/popover-trigger.vue';
import { flush } from '../../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getPanel(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

const delivery = () => [
  h(PopoverTrigger, { controls: 'delivery' }, () => 'Delivery'),
  h(Popover, { id: 'delivery' }, () => h('p', 'Delivered on Tuesday.')),
];

// The owner card of a shared list: one dialog for every owner's name, which
// shows the owner whose name was pressed.
const OwnerCard = defineComponent({
  setup() {
    const owners = ['Ann', 'Bob'];
    const shown = ref('');
    return () => [
      h('p', [
        'A list by ',
        ...owners.flatMap((owner, index) => [
          index > 0 ? ' and ' : '',
          h(PopoverTrigger, { controls: 'owner-card', onClick: () => (shown.value = owner) }, () => owner),
        ]),
      ]),
      h(Popover, { id: 'owner-card', role: 'dialog', 'aria-label': shown.value || 'Owner' }, () => [
        h('strong', shown.value),
        h('button', { type: 'button' }, `Befriend ${shown.value}`),
      ]),
    ];
  },
});

describe('Popover (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens the panel when the trigger is pressed', async () => {
    await mountVue(delivery);

    await userEvent.click(screen.getByRole('button', { name: 'Delivery' }));

    expect(getPanel('delivery')).toHaveAttribute(POPOVER_OPEN);
  });

  it('renders a dialog panel as a <dialog>', async () => {
    await mountVue(() => h(Popover, { id: 'gift', role: 'dialog', 'aria-label': 'Add a gift' }, () => h('input')));

    expect(getPanel('gift').localName).toBe('dialog');
  });

  it('names the panel with aria-label', async () => {
    await mountVue(() => h(Popover, { id: 'amount', role: 'group', 'aria-label': 'Amount' }, () => h('button', 'More')));

    expect(getPanel('amount')).toHaveAttribute('aria-label', 'Amount');
  });

  it('names the close button with close-label', async () => {
    await mountVue(() =>
      h(Popover, { id: 'gift', role: 'dialog', 'aria-label': 'Cadeau', closeLabel: 'Sluiten' }, () => h('input')),
    );

    expect(screen.getByRole('button', { name: 'Sluiten', hidden: true })).toBeInTheDocument();
  });

  it('passes class to the panel', async () => {
    await mountVue(() => h(Popover, { id: 'delivery', class: 'note' }, () => 'Text'));

    expect(getPanel('delivery')).toHaveClass('note');
  });

  it('emits update:open with true when the user opens it', async () => {
    const handleUpdate = vi.fn();
    await mountVue(() => [
      h(PopoverTrigger, { controls: 'delivery' }, () => 'Delivery'),
      h(Popover, { id: 'delivery', 'onUpdate:open': handleUpdate }, () => 'Text'),
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'Delivery' }));

    expect(handleUpdate).toHaveBeenCalledWith(true);
  });

  it('keeps v-model:open in step when Escape closes it', async () => {
    const open = ref(true);
    await mountVue(() => [
      h(PopoverTrigger, { controls: 'delivery' }, () => 'Delivery'),
      h(
        Popover,
        { id: 'delivery', open: open.value, 'onUpdate:open': (value: boolean) => (open.value = value) },
        () => h('button', 'Copy'),
      ),
    ]);

    await userEvent.keyboard('{Escape}');

    expect(open.value).toBe(false);
  });

  it('closes when the bound open turns false', async () => {
    const open = ref(true);
    await mountVue(() => [
      h(PopoverTrigger, { controls: 'delivery' }, () => 'Delivery'),
      h(Popover, { id: 'delivery', open: open.value }, () => 'Text'),
    ]);

    open.value = false;
    await flush();

    expect(getPanel('delivery')).not.toHaveAttribute(POPOVER_OPEN);
  });

  it('moves focus into the shared dialog', async () => {
    await mountVue(OwnerCard);

    await userEvent.click(screen.getByRole('button', { name: 'Bob' }));

    expect(document.activeElement).toHaveTextContent('Befriend Bob');
  });

  it('reports a trigger whose controls matches no element', async () => {
    await mountVue(() => h(PopoverTrigger, { controls: 'missing' }, () => 'Delivery'));

    expect(screen.getByRole('button', { name: 'Delivery' }).getAttribute('data-artui-error')).toContain('commandfor="missing"');
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => [
      ...delivery(),
      h(Popover, { id: 'gift', role: 'dialog', 'aria-label': 'Add a gift' }, () => h('input', { 'aria-label': 'What' })),
    ]);

    expect(warnings).toEqual([]);
  });
});
