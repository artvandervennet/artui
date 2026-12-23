'use client';

import { DropdownMenu } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type DisabledItem = 'shown' | 'hidden';
type Opener = 'button' | 'context area' | 'menubar';

const DISABLED_ITEM: DisabledItem[] = ['shown', 'hidden'];
const OPENERS: Opener[] = ['button', 'context area', 'menubar'];

/** One menu item in the generated code: `call` is the statement its action runs. */
interface MenuAction {
  label: string;
  id: string;
  call: string;
}

const PROFILE: MenuAction = { label: 'Profile', id: 'profile', call: "go('/profile')" };
const SETTINGS: MenuAction = { label: 'Settings', id: 'settings', call: "go('/settings')" };
const DELETE_ACCOUNT: MenuAction = {
  label: 'Delete account (unavailable)',
  id: 'delete-account',
  call: "go('/account/delete')",
};
const LIGHT_THEME: MenuAction = {
  label: 'Light theme',
  id: 'light-theme',
  call: "setTheme('light')",
};
const DARK_THEME: MenuAction = { label: 'Dark theme', id: 'dark-theme', call: "setTheme('dark')" };
const SIGN_OUT: MenuAction = { label: 'Sign out', id: 'sign-out', call: 'signOut()' };
const SHORTCUTS: MenuAction = {
  label: 'Keyboard shortcuts',
  id: 'shortcuts',
  call: "go('/help/shortcuts')",
};

const ENABLED_ACTIONS = [PROFILE, SETTINGS, LIGHT_THEME, DARK_THEME, SIGN_OUT];

const HINTS: Record<Opener, string> = {
  button: 'Try Down and Up, typeahead, Home and End, Escape, and Arrow Right on Preferences.',
  'context area':
    'Right-click the area, or press the context-menu key on its link. Shift with a right click keeps the browser menu.',
  menubar: 'Focus Account, then try Left and Right, Down to open, and Right again inside a menu.',
};

export function DropdownMenuPlayground() {
  const [disabledItem, setDisabledItem] = usePlaygroundState<DisabledItem>(
    'dropdown-menu:disabledItem',
    'shown',
  );
  const [opener, setOpener] = usePlaygroundState<Opener>('dropdown-menu:opener', 'button');
  const [lastAction, setLastAction] = usePlaygroundState<string | null>(
    'dropdown-menu:lastAction',
    null,
  );

  const showDisabled = disabledItem === 'shown';

  const code: PlaygroundCode = {
    html: getHtmlCode(showDisabled, opener),
    react: getReactCode(showDisabled, opener),
    vue: getVueCode(showDisabled, opener),
    svelte: getSvelteCode(showDisabled, opener),
    angular: getAngularCode(showDisabled, opener),
  };

  const content = (
    <DropdownMenu.Content>
      <DropdownMenu.Item onSelect={() => setLastAction('Navigated to profile')}>
        Profile
      </DropdownMenu.Item>
      <DropdownMenu.Item onSelect={() => setLastAction('Navigated to settings')}>
        Settings
      </DropdownMenu.Item>
      {showDisabled && (
        <DropdownMenu.Item onSelect={() => setLastAction('Delete')} disabled>
          Delete account (unavailable)
        </DropdownMenu.Item>
      )}
      <DropdownMenu.Separator />
      <DropdownMenu.Sub>
        <DropdownMenu.SubTrigger>Preferences</DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent>
          <DropdownMenu.Item onSelect={() => setLastAction('Theme: light')}>
            Light theme
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => setLastAction('Theme: dark')}>
            Dark theme
          </DropdownMenu.Item>
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>
      <DropdownMenu.Separator />
      <DropdownMenu.Item onSelect={() => setLastAction('Signed out')}>Sign out</DropdownMenu.Item>
    </DropdownMenu.Content>
  );

  return (
    <Playground
      name="DropdownMenuPlayground"
      // Full width: beside the controls the submenu has no room and covers its own item.
      isStacked
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          {opener === 'button' && (
            <DropdownMenu>
              <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
              {content}
            </DropdownMenu>
          )}
          {opener === 'context area' && (
            <DropdownMenu>
              <DropdownMenu.ContextTrigger
                menuLabel="Account actions"
                className="rounded-lg border border-dashed border-fd-border px-10 py-6"
              >
                <a href="#account" className="underline">
                  Your account
                </a>
              </DropdownMenu.ContextTrigger>
              {content}
            </DropdownMenu>
          )}
          {opener === 'menubar' && (
            <DropdownMenu.Bar aria-label="App">
              <DropdownMenu>
                <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
                {content}
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenu.Trigger>Help</DropdownMenu.Trigger>
                <DropdownMenu.Content>
                  <DropdownMenu.Item onSelect={() => setLastAction('Keyboard shortcuts')}>
                    Keyboard shortcuts
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu>
            </DropdownMenu.Bar>
          )}

          <p className="m-0 text-xs text-fd-muted-foreground">{HINTS[opener]}</p>

          {lastAction && (
            <p className="m-0 text-xs text-fd-muted-foreground">
              Last action: <span className="font-mono">{lastAction}</span>
            </p>
          )}
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="opens from"
            options={OPENERS}
            value={opener}
            onChange={setOpener}
          />
          <PlaygroundToggle
            label="disabled item"
            options={DISABLED_ITEM}
            value={disabledItem}
            onChange={setDisabledItem}
          />
        </>
      }
    />
  );
}

/**
 * The element markup, the same in HTML, Svelte and Angular apart from how an
 * item runs its action. A disabled item needs no action: the element stops its click.
 */
function getMarkup(
  showDisabled: boolean,
  opener: Opener,
  itemAction: (action: MenuAction) => string,
  hr: string,
): string {
  const item = (action: MenuAction) =>
    `<button type="button"${itemAction(action)}>${action.label}</button>`;
  const groupName = opener === 'context area' ? ' aria-label="Account actions"' : '';
  const accountMenu = [
    '<div id="account-menu" popover>',
    `  <div focusgroup="menu nomemory"${groupName}>`,
    `    ${item(PROFILE)}`,
    `    ${item(SETTINGS)}`,
    ...(showDisabled
      ? [`    <button type="button" aria-disabled="true">${DELETE_ACCOUNT.label}</button>`]
      : []),
    `    ${hr}`,
    '    <button type="button" commandfor="theme-menu" command="toggle-popover">Preferences</button>',
    '    <div id="theme-menu" popover>',
    '      <div focusgroup="menu nomemory">',
    `        ${item(LIGHT_THEME)}`,
    `        ${item(DARK_THEME)}`,
    '      </div>',
    '    </div>',
    `    ${hr}`,
    `    ${item(SIGN_OUT)}`,
    '  </div>',
    '</div>',
  ];
  const accountButton =
    '<button type="button" commandfor="account-menu" command="toggle-popover">Account</button>';

  if (opener === 'context area') {
    return [
      '<artui-menu>',
      '  <div data-artui-context-trigger>',
      '    <a href="/account">Your account</a>',
      '  </div>',
      ...accountMenu.map((line) => `  ${line}`),
      '</artui-menu>',
    ].join('\n');
  }
  if (opener === 'menubar') {
    return [
      '<artui-menubar aria-label="App">',
      `  ${accountButton}`,
      ...accountMenu.map((line) => `  ${line}`),
      '  <button type="button" commandfor="help-menu" command="toggle-popover">Help</button>',
      '  <div id="help-menu" popover>',
      '    <div focusgroup="menu nomemory">',
      `      ${item(SHORTCUTS)}`,
      '    </div>',
      '  </div>',
      '</artui-menubar>',
    ].join('\n');
  }
  return [
    '<artui-menu>',
    `  ${accountButton}`,
    ...accountMenu.map((line) => `  ${line}`),
    '</artui-menu>',
  ].join('\n');
}

/** The DropdownMenu tree of the React and Vue layers. */
function getLayerTree(
  showDisabled: boolean,
  opener: Opener,
  tag: (part: string) => string,
  item: (action: MenuAction, isDisabled?: boolean) => string,
  menuLabel: string,
): string {
  const content = [
    `<${tag('Content')}>`,
    `  ${item(PROFILE)}`,
    `  ${item(SETTINGS)}`,
    ...(showDisabled ? [`  ${item(DELETE_ACCOUNT, true)}`] : []),
    `  <${tag('Separator')} />`,
    `  <${tag('Sub')}>`,
    `    <${tag('SubTrigger')}>Preferences</${tag('SubTrigger')}>`,
    `    <${tag('SubContent')}>`,
    `      ${item(LIGHT_THEME)}`,
    `      ${item(DARK_THEME)}`,
    `    </${tag('SubContent')}>`,
    `  </${tag('Sub')}>`,
    `  <${tag('Separator')} />`,
    `  ${item(SIGN_OUT)}`,
    `</${tag('Content')}>`,
  ];
  const opening =
    opener === 'context area'
      ? [
          `<${tag('ContextTrigger')} ${menuLabel}="Account actions">`,
          '  <a href="/account">Your account</a>',
          `</${tag('ContextTrigger')}>`,
        ]
      : [`<${tag('Trigger')}>Account</${tag('Trigger')}>`];
  const menu = [
    `<${tag('')}>`,
    ...[...opening, ...content].map((line) => `  ${line}`),
    `</${tag('')}>`,
  ];
  if (opener !== 'menubar') return menu.join('\n');

  return [
    `<${tag('Bar')} aria-label="App">`,
    ...menu.map((line) => `  ${line}`),
    `  <${tag('')}>`,
    `    <${tag('Trigger')}>Help</${tag('Trigger')}>`,
    `    <${tag('Content')}>`,
    `      ${item(SHORTCUTS)}`,
    `    </${tag('Content')}>`,
    `  </${tag('')}>`,
    `</${tag('Bar')}>`,
  ].join('\n');
}

function getHtmlCode(showDisabled: boolean, opener: Opener): string {
  const markup = getMarkup(
    showDisabled,
    opener,
    (action) => ` id="${action.id}"`,
    '<hr aria-hidden="true">',
  );
  return [
    markup,
    '',
    '<script type="module">',
    indent(getActionFunctions(''), 1),
    '',
    ...getEnabledActions(opener).map(
      (action) =>
        `  document.getElementById('${action.id}').addEventListener('click', ${toCallback(action.call)});`,
    ),
    '</script>',
  ].join('\n');
}

function getReactCode(showDisabled: boolean, opener: Opener): string {
  const tree = getLayerTree(
    showDisabled,
    opener,
    (part) => (part ? `DropdownMenu.${part}` : 'DropdownMenu'),
    (action, isDisabled) =>
      `<DropdownMenu.Item onSelect={${toCallback(action.call)}}${isDisabled ? ' disabled' : ''}>${action.label}</DropdownMenu.Item>`,
    'menuLabel',
  );
  return [
    "import { DropdownMenu } from '@/components/ui/react/dropdown-menu';",
    '',
    getActionFunctions(': string', ": 'light' | 'dark'"),
    '',
    'export function AccountMenu() {',
    '  return (',
    indent(tree, 2),
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(showDisabled: boolean, opener: Opener): string {
  const tree = getLayerTree(
    showDisabled,
    opener,
    (part) => `DropdownMenu${part}`,
    (action, isDisabled) => {
      const handler = action.call.endsWith('()') ? action.call.slice(0, -2) : action.call;
      return `<DropdownMenuItem${isDisabled ? ' disabled' : ''} @select="${handler}">${action.label}</DropdownMenuItem>`;
    },
    'menu-label',
  );
  const parts = [
    '',
    ...(opener === 'menubar' ? ['Bar'] : []),
    'Content',
    ...(opener === 'context area' ? ['ContextTrigger'] : []),
    'Item',
    'Separator',
    'Sub',
    'SubContent',
    'SubTrigger',
    ...(opener === 'context area' ? [] : ['Trigger']),
  ];
  return [
    '<script setup lang="ts">',
    ...parts.map(
      (part) =>
        `import DropdownMenu${part} from '@/components/ui/vue/dropdown-menu${toFileSuffix(part)}.vue';`,
    ),
    '',
    getActionFunctions(': string', ": 'light' | 'dark'"),
    '</script>',
    '',
    '<template>',
    indent(tree, 1),
    '</template>',
  ].join('\n');
}

function getSvelteCode(showDisabled: boolean, opener: Opener): string {
  const markup = getMarkup(
    showDisabled,
    opener,
    (action) => ` onclick={${toCallback(action.call)}}`,
    '<hr aria-hidden="true" />',
  );
  return [
    '<script lang="ts">',
    indent(getActionFunctions(': string', ": 'light' | 'dark'"), 1),
    '</script>',
    '',
    markup,
  ].join('\n');
}

function getAngularCode(showDisabled: boolean, opener: Opener): string {
  const markup = getMarkup(
    showDisabled,
    opener,
    (action) => ` (click)="${action.call}"`,
    '<hr aria-hidden="true" />',
  );
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-account-menu',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class AccountMenu {',
    '  protected go(path: string): void {',
    '    location.assign(path);',
    '  }',
    '',
    "  protected setTheme(theme: 'light' | 'dark'): void {",
    '    document.documentElement.dataset.theme = theme;',
    '  }',
    '',
    '  protected signOut(): void {',
    "    document.cookie = 'session=; Max-Age=0; path=/';",
    "    this.go('/login');",
    '  }',
    '}',
  ].join('\n');
}

function getEnabledActions(opener: Opener): MenuAction[] {
  return opener === 'menubar' ? [...ENABLED_ACTIONS, SHORTCUTS] : ENABLED_ACTIONS;
}

/** The functions the items call, with TypeScript parameter types where the language has them. */
function getActionFunctions(pathType: string, themeType = pathType): string {
  return [
    `function go(path${pathType}) {`,
    '  location.assign(path);',
    '}',
    '',
    `function setTheme(theme${themeType}) {`,
    '  document.documentElement.dataset.theme = theme;',
    '}',
    '',
    'function signOut() {',
    "  document.cookie = 'session=; Max-Age=0; path=/';",
    "  go('/login');",
    '}',
  ].join('\n');
}

/** `signOut()` becomes `signOut`; any other call is wrapped in an arrow function. */
function toCallback(call: string): string {
  return call.endsWith('()') ? call.slice(0, -2) : `() => ${call}`;
}

function toFileSuffix(part: string): string {
  return part.replace(/([A-Z])/g, '-$1').toLowerCase();
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => (line ? prefix + line : line))
    .join('\n');
}
