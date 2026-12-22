'use client';

import { SkipLink } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundTextField } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const VAGUE_TEXTS = ['skip', 'skip link', 'click here', 'here', 'link'];

export function SkipLinkPlayground() {
  const [label, setLabel] = usePlaygroundState('skip-link:label', 'Skip to main content');

  const isUnnamed = label.trim() === '';
  const isVague = VAGUE_TEXTS.includes(label.trim().toLowerCase());
  const markup = getMarkup(label);
  const code: PlaygroundCode = {
    html: markup,
    react: [
      `<SkipLink href="#main">${label}</SkipLink>`,
      '<header>…</header>',
      '<main id="main">…</main>',
    ].join('\n'),
    vue: [
      '<script setup lang="ts">',
      "import SkipLink from '@/components/ui/vue/skip-link.vue';",
      '</script>',
      '',
      '<template>',
      `  <SkipLink href="#main" label="${label}" />`,
      '  <header>…</header>',
      '  <main id="main">…</main>',
      '</template>',
    ].join('\n'),
    svelte: markup,
    angular: [
      "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
      '',
      '@Component({',
      "  selector: 'app-root',",
      '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
      '  template: `',
      ...markup.split('\n').map((line) => `    ${line}`),
      '  `,',
      '})',
      'export class App {}',
    ].join('\n'),
  };

  return (
    <Playground
      name="SkipLinkPlayground"
      previewClass="bg-fd-card p-6 min-h-[200px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-md rounded-lg border border-fd-border bg-fd-background p-3 [contain:layout]">
          <p className="m-0 min-h-11 text-sm text-fd-muted-foreground">
            Click this line, then press Tab.
          </p>
          <SkipLink href="#skip-link-playground-content">
            {label as 'Skip to main content'}
          </SkipLink>
          <div className="flex flex-wrap gap-3 border-b border-fd-border py-3 text-sm">
            <a href="/docs">Docs</a>
            <a href="/docs/getting-started">Getting started</a>
            <a href="/docs/faq">FAQ</a>
          </div>
          <p id="skip-link-playground-content" className="m-0 scroll-mt-24 pt-3 text-sm">
            The main content starts here.
          </p>
        </div>
      }
      code={code}
      controls={
        <PlaygroundTextField
          label="text"
          value={label}
          onChange={setLabel}
          placeholder="Say where it leads…"
          hint={
            isUnnamed || isVague ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                &#9888; {isUnnamed ? 'No text' : 'A text that does not say where'}: the error
                overlay appears in development
              </p>
            ) : undefined
          }
        />
      }
    />
  );
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(label: string): string {
  return [
    `<artui-skip-link><a href="#main">${label}</a></artui-skip-link>`,
    '<header>…</header>',
    '<main id="main">…</main>',
  ].join('\n');
}
