import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Tabs } from '../../../components/tabs/react/tabs';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';

import type { TabsProps } from '../../../components/tabs/react/tabs';

const TABS = 'artui-tabs > [role="tablist"] > [role="tab"]';
const PANELS = 'artui-tabs > [role="tabpanel"]';

function getTabs(root: ParentNode = document): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(TABS));
}

function getTab(index: number, root: ParentNode = document): HTMLButtonElement {
  return getTabs(root)[index] as HTMLButtonElement;
}

function getPanel(index: number, root: ParentNode = document): HTMLElement {
  return root.querySelectorAll<HTMLElement>(PANELS)[index] as HTMLElement;
}

function getShownStates(root: ParentNode = document): boolean[] {
  return Array.from(root.querySelectorAll(PANELS), (panel) => !panel.hasAttribute('hidden'));
}

function getSelectedStates(root: ParentNode = document): (string | null)[] {
  return getTabs(root).map((tab) => tab.getAttribute('aria-selected'));
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

async function userClick(element: HTMLElement): Promise<void> {
  await act(async () => {
    element.click();
    await flush();
  });
}

async function pressKey(element: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(key);
  await settle();
}

async function settle(): Promise<void> {
  await act(async () => {
    await flush();
  });
}

// What the browser does when find-in-page matches text in a hidden panel.
async function revealByFindInPage(panel: HTMLElement): Promise<void> {
  await act(async () => {
    panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
    panel.removeAttribute('hidden');
    await flush();
  });
}

type AccountTabsProps = Partial<Pick<TabsProps, 'orientation' | 'activation' | 'className'>> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  isSecurityDisabled?: boolean;
};

function AccountTabs({ value, defaultValue = 'profile', isSecurityDisabled = false, ...options }: AccountTabsProps) {
  const valueProps = value === undefined ? { defaultValue } : { value };
  return (
    <Tabs {...valueProps} {...options}>
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security" disabled={isSecurityDisabled}>
          Security
        </Tabs.Tab>
        <Tabs.Tab value="billing">
          Billing <span>2</span>
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">
        <label>
          Name <input name="name" />
        </label>
      </Tabs.Panel>
      <Tabs.Panel value="security">Two-factor sign-in is on.</Tabs.Panel>
      <Tabs.Panel value="billing">No invoices yet.</Tabs.Panel>
    </Tabs>
  );
}

describe('Tabs', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders each tab as a button in the tab list', () => {
      render(<AccountTabs />);

      expect(document.querySelectorAll('artui-tabs > [role="tablist"] > button[type="button"][role="tab"]')).toHaveLength(3);
    });

    it('names the tab list', () => {
      render(<AccountTabs />);

      expect(document.querySelector('[role="tablist"]')).toHaveAttribute('aria-label', 'Account');
    });

    it('puts the value on its tab', () => {
      render(<AccountTabs />);

      expect(getTab(1)).toHaveAttribute('value', 'security');
    });

    it('puts the value on its panel as data-value', () => {
      render(<AccountTabs />);

      expect(getPanel(1)).toHaveAttribute('data-value', 'security');
    });

    it('renders no aria-controls on a tab', () => {
      render(<AccountTabs />);

      expect(getTab(2)).not.toHaveAttribute('aria-controls');
    });

    it('renders no id on a panel', () => {
      render(<AccountTabs />);

      expect(getPanel(2)).not.toHaveAttribute('id');
    });

    it('names each panel after its own tab', () => {
      render(<AccountTabs />);

      expect(document.getElementById(getPanel(2).getAttribute('aria-labelledby') ?? '')).toBe(getTab(2));
    });

    it('marks a disabled tab aria-disabled, keeping it focusable', () => {
      render(<AccountTabs isSecurityDisabled />);

      expect(getTab(1)).toHaveAttribute('aria-disabled', 'true');
    });

    it('never gives a disabled tab the disabled attribute', () => {
      render(<AccountTabs isSecurityDisabled />);

      expect(getTab(1)).not.toHaveAttribute('disabled');
    });

    it('writes orientation on the element and the tab list', () => {
      render(<AccountTabs orientation="vertical" />);

      expect(document.querySelector('[role="tablist"]')).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('writes activation on the element', () => {
      render(<AccountTabs activation="manual" />);

      expect(document.querySelector('artui-tabs')).toHaveAttribute('activation', 'manual');
    });

    it('puts className on the element', () => {
      render(<AccountTabs className="account" />);

      expect(document.querySelector('artui-tabs')).toHaveClass('account');
    });

    it('puts the List, Tab and Panel className on their elements', () => {
      render(
        <Tabs defaultValue="a">
          <Tabs.List aria-label="Letters" className="list">
            <Tabs.Tab value="a" className="tab">
              A
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="a" className="panel">
            Panel A
          </Tabs.Panel>
        </Tabs>,
      );

      expect([
        document.querySelector('[role="tablist"]')?.className,
        getTab(0).className,
        getPanel(0).className,
      ]).toEqual(['list', 'tab', 'panel']);
    });
  });

  describe('selecting', () => {
    it('shows the defaultValue panel', () => {
      render(<AccountTabs defaultValue="security" />);

      expect(getShownStates()).toEqual([false, true, false]);
    });

    it('selects a tab on click', async () => {
      render(<AccountTabs />);

      await userClick(getTab(2));

      expect(getShownStates()).toEqual([false, false, true]);
    });

    it('ArrowRight selects the next tab', async () => {
      render(<AccountTabs />);

      await pressKey(getTab(0), '{ArrowRight}');

      expect(getSelectedStates()).toEqual(['false', 'true', 'false']);
    });

    it('ArrowRight only moves focus with manual activation', async () => {
      render(<AccountTabs activation="manual" />);

      await pressKey(getTab(0), '{ArrowRight}');

      expect(getSelectedStates()).toEqual(['true', 'false', 'false']);
    });

    it('does not select a disabled tab on click', async () => {
      render(<AccountTabs isSecurityDisabled />);

      await userClick(getTab(1));

      expect(getShownStates()).toEqual([true, false, false]);
    });

    it('selects the tab whose panel find-in-page reveals', async () => {
      render(<AccountTabs />);

      await revealByFindInPage(getPanel(2));

      expect(getSelectedStates()).toEqual(['false', 'false', 'true']);
    });

    it('gives a panel without focusable content tabindex="0"', async () => {
      render(<AccountTabs defaultValue="security" />);
      await settle();

      expect(getPanel(1)).toHaveAttribute('tabindex', '0');
    });

    it('leaves tabindex off a panel that holds a field', async () => {
      render(<AccountTabs />);
      await settle();

      expect(getPanel(0)).not.toHaveAttribute('tabindex');
    });
  });

  describe('controlled value', () => {
    it('shows the panel value names', async () => {
      render(<AccountTabs value="billing" />);
      await settle();

      expect(getShownStates()).toEqual([false, false, true]);
    });

    it('moves the selection when value changes', async () => {
      const { rerender } = render(<AccountTabs value="profile" />);
      await settle();

      rerender(<AccountTabs value="billing" />);
      await settle();

      expect(getSelectedStates()).toEqual(['false', 'false', 'true']);
    });

    it('hides the panel it leaves with hidden="until-found" when value changes', async () => {
      const { rerender } = render(<AccountTabs value="profile" />);
      await settle();

      rerender(<AccountTabs value="billing" />);
      await settle();

      expect(getPanel(0)).toHaveAttribute('hidden', 'until-found');
    });

    it('calls onValueChange with the value the user selects', async () => {
      const onValueChange = vi.fn();
      render(<AccountTabs onValueChange={onValueChange} />);

      await userClick(getTab(2));

      expect(onValueChange.mock.calls).toEqual([['billing']]);
    });

    it('calls onValueChange when find-in-page selects a tab', async () => {
      const onValueChange = vi.fn();
      render(<AccountTabs onValueChange={onValueChange} />);

      await revealByFindInPage(getPanel(1));

      expect(onValueChange.mock.calls).toEqual([['security']]);
    });

    it('ignores the change event of nested tabs', async () => {
      const onValueChange = vi.fn();
      render(
        <Tabs defaultValue="outer" onValueChange={onValueChange}>
          <Tabs.List aria-label="Outer">
            <Tabs.Tab value="outer">Outer</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="outer">
            <AccountTabs />
          </Tabs.Panel>
        </Tabs>,
      );
      const innerTab = document.querySelector<HTMLElement>('[value="billing"]') as HTMLElement;

      await userClick(innerTab);

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('keeps the tab the user picked while the page has not answered', async () => {
      render(<AccountTabs value="profile" />);
      await settle();

      await userClick(getTab(2));

      expect(getShownStates()).toEqual([false, false, true]);
    });
  });

  describe('misuse reports', () => {
    it('logs nothing for correct use', async () => {
      render(<AccountTabs />);
      await settle();

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('reports a tab without a panel', async () => {
      render(
        <Tabs defaultValue="a">
          <Tabs.List aria-label="Letters">
            <Tabs.Tab value="a">A</Tabs.Tab>
            <Tabs.Tab value="b">B</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="a">Panel A</Tabs.Panel>
        </Tabs>,
      );
      await settle();

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 1.3.1]: Tab "b" has no panel. Add <div role="tabpanel" data-value="b"> after the tab list.',
      );
    });

    it('reports a tab whose name only turns out empty at runtime', async () => {
      const empty = '' as never;
      render(
        <Tabs defaultValue="a">
          <Tabs.List aria-label="Letters">
            <Tabs.Tab value="a">{empty}</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="a">Panel A</Tabs.Panel>
        </Tabs>,
      );
      await settle();

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 4.1.2]: Tab "a" has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('throws when a part is rendered outside Tabs', () => {
      expect(() => render(<Tabs.Panel value="a">Panel A</Tabs.Panel>)).toThrow(
        '[artui] <Tabs.Panel> must be rendered inside <Tabs>.',
      );
    });
  });

  describe('server rendering', () => {
    it('marks the defaultValue tab selected in the server HTML', () => {
      const html = parseServerHtml(renderToString(<AccountTabs defaultValue="security" />));

      expect(getSelectedStates(html)).toEqual(['false', 'true', 'false']);
    });

    it('hides every other panel in the server HTML', () => {
      const html = parseServerHtml(renderToString(<AccountTabs defaultValue="security" />));

      expect(getShownStates(html)).toEqual([false, true, false]);
    });

    it('makes only the selected tab a Tab stop in the server HTML', () => {
      const html = parseServerHtml(renderToString(<AccountTabs defaultValue="security" />));

      expect(getTabs(html).map((tab) => tab.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
    });

    it('renders the controlled value on the element', () => {
      const html = renderToString(<AccountTabs value="billing" />);

      expect(html).toMatch(/^<artui-tabs value="billing"/);
    });

    it('switches hidden panels to hidden="until-found" once the element upgrades the server HTML', async () => {
      const container = await renderServerHtml(<AccountTabs />);

      expect(getPanel(1, container)).toHaveAttribute('hidden', 'until-found');
    });

    it('keeps the server selection when the element upgrades', async () => {
      const container = await renderServerHtml(<AccountTabs defaultValue="billing" />);

      expect(getShownStates(container)).toEqual([false, false, true]);
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<AccountTabs defaultValue="security" isSecurityDisabled />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a warning after the element upgraded the server HTML', async () => {
      await hydrate(<AccountTabs defaultValue="security" isSecurityDisabled />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    // In a production bundle React often hydrates before the element's first update.
    it('hydrates without a warning when React runs before the element', async () => {
      const ui = <AccountTabs defaultValue="security" />;
      const container = document.createElement('div');
      container.innerHTML = renderToString(ui);
      document.body.append(container);

      await hydrate(ui, { container });
      await settle();

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the server-rendered nodes through hydration', async () => {
      const ui = <AccountTabs />;
      const container = await renderServerHtml(ui);
      const serverPanel = getPanel(2, container);

      await hydrate(ui, { container });

      expect(getPanel(2, container)).toBe(serverPanel);
    });

    it('calls onValueChange after hydration', async () => {
      const onValueChange = vi.fn();
      await hydrate(<AccountTabs onValueChange={onValueChange} />);

      await userClick(getTab(1));

      expect(onValueChange.mock.calls).toEqual([['security']]);
    });
  });
});
