'use client';

import { Nav } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type FoldOption = 'below 48rem' | 'always' | 'never';
type ToggleLabel = 'Menu' | 'Browse';

const FOLD_OPTIONS: FoldOption[] = ['below 48rem', 'always', 'never'];
const TOGGLE_LABELS: ToggleLabel[] = ['Menu', 'Browse'];

const LINKS_ID = 'main-links';
const LINKS = [
  { href: '/', text: 'Home', isCurrent: true },
  { href: '/work', text: 'Work', isCurrent: false },
  { href: '/about', text: 'About', isCurrent: false },
] as const;
// The rule a skin writes to move the fold: the links fold while the toggle is displayed.
const FOLD_ALWAYS_CSS =
  'artui-nav.always-folded > nav > button[command="--toggle"] { display: inline-flex; }';

type CodeOptions = {
  fold: FoldOption;
  hasAction: boolean;
  toggleLabel: ToggleLabel;
};

export function NavPlayground() {
  const [fold, setFold] = usePlaygroundState<FoldOption>('nav:fold', 'always');
  const [hasAction, setHasAction] = usePlaygroundState('nav:hasAction', true);
  const [toggleLabel, setToggleLabel] = usePlaygroundState<ToggleLabel>('nav:toggleLabel', 'Menu');
  const [status, setStatus] = usePlaygroundState('nav:status', '');

  const options: CodeOptions = { fold, hasAction, toggleLabel };
  const markup = getMarkup(options);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(options),
    vue: getVueCode(options),
    svelte: markup,
    angular: getAngularCode(
      getMarkup({ ...options, fold: fold === 'always' ? 'below 48rem' : fold }),
      fold === 'always',
    ),
  };

  return (
    <Playground
      name="NavPlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col gap-4"
      preview={
        <>
          <style>
            {FOLD_ALWAYS_CSS.replace('artui-nav.always-folded', '.nav-playground-folded')}
          </style>
          <Nav
            aria-label="Playground site"
            className={fold === 'always' ? 'nav-playground-folded' : undefined}
            onOpenChange={(open) => setStatus(open ? 'Menu open.' : 'Menu closed.')}
          >
            {fold === 'never' ? null : <Nav.Toggle>{toggleLabel}</Nav.Toggle>}
            <Nav.Links>
              {LINKS.map((link) => (
                <Nav.Item key={link.href}>
                  {/* Playground links stay on this page. */}
                  <a
                    href={`#nav-playground${link.href === '/' ? '' : `-${link.text.toLowerCase()}`}`}
                    aria-current={link.isCurrent ? 'page' : undefined}
                  >
                    {link.text}
                  </a>
                </Nav.Item>
              ))}
              {hasAction ? (
                <Nav.Item fold>
                  <button
                    type="button"
                    className="min-h-11 whitespace-nowrap px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]"
                    onClick={() => setStatus('Logged out.')}
                  >
                    Log out
                  </button>
                </Nav.Item>
              ) : null}
            </Nav.Links>
          </Nav>
          <output className="text-sm text-fd-muted-foreground">{status}</output>
          <p className="text-xs text-fd-muted-foreground">
            Try <kbd className="font-mono">Tab</kbd> from the toggle,{' '}
            <kbd className="font-mono">Esc</kbd>, and a click outside.
          </p>
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle label="fold" options={FOLD_OPTIONS} value={fold} onChange={setFold} />
          <PlaygroundToggle
            label="fold action"
            options={['true', 'false'] as const}
            value={hasAction ? 'true' : 'false'}
            onChange={(value) => setHasAction(value === 'true')}
          />
          <PlaygroundToggle
            label="toggle label"
            options={TOGGLE_LABELS}
            value={toggleLabel}
            onChange={setToggleLabel}
          />
        </>
      }
    />
  );
}

function getReactCode({ fold, hasAction, toggleLabel }: CodeOptions): string {
  const lines = ["import { Nav } from '@/components/ui/react/nav';", ''];
  if (fold === 'always') lines.push(`// In your CSS: ${FOLD_ALWAYS_CSS}`, '');
  lines.push(
    'export function SiteNav() {',
    '  return (',
    `    <Nav aria-label="Main"${fold === 'always' ? ' className="always-folded"' : ''}>`,
  );
  if (fold !== 'never')
    lines.push(
      toggleLabel === 'Menu'
        ? '      <Nav.Toggle />'
        : `      <Nav.Toggle>${toggleLabel}</Nav.Toggle>`,
    );
  lines.push('      <Nav.Links>');
  for (const link of LINKS) {
    lines.push(
      `        <Nav.Item><a href="${link.href}"${link.isCurrent ? ' aria-current="page"' : ''}>${link.text}</a></Nav.Item>`,
    );
  }
  if (hasAction)
    lines.push(
      '        <Nav.Item fold><button type="button" onClick={logOut}>Log out</button></Nav.Item>',
    );
  lines.push('      </Nav.Links>', '    </Nav>', '  );', '}');
  return lines.join('\n');
}

function getVueCode({ fold, hasAction, toggleLabel }: CodeOptions): string {
  const lines = [
    '<script setup lang="ts">',
    "import Nav from '@/components/ui/vue/nav.vue';",
    "import NavItem from '@/components/ui/vue/nav-item.vue';",
    "import NavLinks from '@/components/ui/vue/nav-links.vue';",
  ];
  if (fold !== 'never') lines.push("import NavToggle from '@/components/ui/vue/nav-toggle.vue';");
  lines.push(
    '</script>',
    '',
    '<template>',
    `  <Nav aria-label="Main"${fold === 'always' ? ' class="always-folded"' : ''}>`,
  );
  if (fold !== 'never')
    lines.push(
      toggleLabel === 'Menu' ? '    <NavToggle />' : `    <NavToggle>${toggleLabel}</NavToggle>`,
    );
  lines.push('    <NavLinks>');
  for (const link of LINKS) {
    lines.push(
      `      <NavItem><a href="${link.href}"${link.isCurrent ? ' aria-current="page"' : ''}>${link.text}</a></NavItem>`,
    );
  }
  if (hasAction)
    lines.push(
      '      <NavItem fold><button type="button" @click="logOut">Log out</button></NavItem>',
    );
  lines.push('    </NavLinks>', '  </Nav>', '</template>');
  if (fold === 'always') lines.push('', '<style>', FOLD_ALWAYS_CSS, '</style>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML, Svelte and Angular templates. */
function getMarkup({ fold, hasAction, toggleLabel }: CodeOptions): string {
  const lines: string[] = [];
  if (fold === 'always') lines.push(`<style>${FOLD_ALWAYS_CSS}</style>`, '');
  lines.push(
    `<artui-nav${fold === 'always' ? ' class="always-folded"' : ''}>`,
    '  <nav aria-label="Main">',
  );
  if (fold !== 'never') {
    lines.push(
      `    <button type="button" commandfor="${LINKS_ID}" command="--toggle">${toggleLabel}</button>`,
    );
  }
  lines.push(`    <ul id="${LINKS_ID}">`);
  for (const link of LINKS) {
    lines.push(
      `      <li><a href="${link.href}"${link.isCurrent ? ' aria-current="page"' : ''}>${link.text}</a></li>`,
    );
  }
  if (hasAction) lines.push('      <li data-fold><button type="button">Log out</button></li>');
  lines.push('    </ul>', '  </nav>', '</artui-nav>');
  return lines.join('\n');
}

// Angular drops a <style> in a template, so the fold rule goes in `styles`.
function getAngularCode(markup: string, isAlwaysFolded: boolean): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-site-nav',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    ...(isAlwaysFolded ? [`  styles: \`${FOLD_ALWAYS_CSS}\`,`] : []),
    '  template: `',
    (isAlwaysFolded ? markup.replace('<artui-nav>', '<artui-nav class="always-folded">') : markup)
      .split('\n')
      .map((line) => (line ? `    ${line}` : line))
      .join('\n'),
    '  `,',
    '})',
    'export class SiteNav {}',
  ].join('\n');
}
