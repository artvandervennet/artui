'use client';

import { Card } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type LinkPlace = 'heading' | 'data-card-link';

const TITLE = 'Solid notes';
const DESCRIPTION = 'A notes app that keeps your data in your own pod.';

// Mirrors VAGUE_LINK_TEXTS in card-element.ts, which the @artui/registry entry does not export,
// so the playground can say when the element would report the link text.
const VAGUE = new Set([
  'click',
  'click here',
  'continue reading',
  'find out more',
  'here',
  'learn more',
  'link',
  'more',
  'more details',
  'more info',
  'more information',
  'read more',
  'read on',
  'see more',
  'show more',
  'this link',
  'view details',
  'view more',
]);

function getTextProblem(text: string): string | null {
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (words === '')
    return 'The card link has no accessible name. Add text, aria-label or aria-labelledby.';
  if (!VAGUE.has(words)) return null;
  return `The card link is named "${text.trim()}", which does not say where it goes when read alone, as in a screen reader's list of links. Text around it may satisfy 2.4.4, but the stricter 2.4.9 fails. Put the link in the card's heading, or add what the card is about to its name, such as "${text.trim()} about ${TITLE}".`;
}

export function CardPlayground() {
  const [place, setPlace] = usePlaygroundState<LinkPlace>('card:place', 'heading');
  const [linkText, setLinkText] = usePlaygroundState('card:linkText', TITLE);
  const [hasCredits, setHasCredits] = usePlaygroundState('card:hasCredits', true);

  const problem = getTextProblem(linkText);
  // An empty name is misuse (an error); a vague one still works (a warning).
  const isError = linkText.trim() === '';
  const text = escapeHtml(linkText);
  const code: PlaygroundCode = {
    html: getMarkup(place, text, hasCredits),
    react: getLayerCode(place, text, hasCredits, 'Card.Link'),
    vue: getVueCode(getLayerCode(place, text, hasCredits, 'CardLink')),
    svelte: getMarkup(place, text, hasCredits),
    angular: getAngularCode(getMarkup(place, text, hasCredits)),
  };

  return (
    <Playground
      name="CardPlayground"
      previewClass="bg-fd-card p-8 min-h-[240px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-sm">
          <Card>
            {place === 'heading' ? (
              <h3 className="m-0 text-lg font-semibold">
                <Card.Link href="#solid-notes">{linkText}</Card.Link>
              </h3>
            ) : (
              <h3 className="m-0 text-lg font-semibold">{TITLE}</h3>
            )}
            <p className="mt-2 mb-0 text-sm">{DESCRIPTION}</p>
            {hasCredits ? (
              <p className="mt-2 mb-0 text-sm">
                Made with{' '}
                <a href="#credits" className="underline">
                  the Solid community
                </a>
              </p>
            ) : null}
            {place === 'data-card-link' ? (
              <Card.Link href="#solid-notes" className="mt-2 inline-block text-sm underline">
                {linkText}
              </Card.Link>
            ) : null}
          </Card>
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="link"
            options={['heading', 'data-card-link'] as const}
            value={place}
            onChange={(value) => {
              setPlace(value);
              setLinkText(value === 'heading' ? TITLE : `Read more about ${TITLE}`);
            }}
          />
          <PlaygroundTextField
            label="link text"
            value={linkText}
            onChange={setLinkText}
            placeholder="Say where the link goes…"
            hint={
              problem ? (
                <p className="text-xs text-amber-800 dark:text-amber-400">
                  &#9888; The element {isError ? 'reports' : 'warns about'} this link text in
                  development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="credits link"
            options={['true', 'false'] as const}
            value={hasCredits ? 'true' : 'false'}
            onChange={(value) => setHasCredits(value === 'true')}
          />
          {problem ? (
            <div className="px-4 py-3">
              <div
                className={
                  isError
                    ? 'rounded-md border border-red-800/40 bg-red-50 px-3 py-2 font-mono text-xs text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400'
                    : 'rounded-md border border-amber-800/40 bg-amber-50 px-3 py-2 font-mono text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-500'
                }
              >
                {isError ? '\u2715' : '\u26A0'}&nbsp;[artui] &lt;artui-card&gt; [WCAG&nbsp;
                {isError ? '4.1.2' : '2.4.4'}]:&nbsp;
                {problem}
              </div>
            </div>
          ) : null}
        </>
      }
    />
  );
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(place: LinkPlace, linkText: string, hasCredits: boolean): string {
  const lines = ['<artui-card>'];
  lines.push(
    place === 'heading'
      ? `  <h3><a href="/work/solid-notes">${linkText}</a></h3>`
      : `  <h3>${TITLE}</h3>`,
  );
  lines.push(`  <p>${DESCRIPTION}</p>`);
  if (hasCredits)
    lines.push('  <p>Made with <a href="https://solidproject.org">the Solid community</a></p>');
  if (place === 'data-card-link')
    lines.push(`  <a href="/work/solid-notes" data-card-link>${linkText}</a>`);
  lines.push('</artui-card>');
  return lines.join('\n');
}

/** `<Card>` for the React and Vue layers; they differ only in the name of the link component. */
function getLayerCode(
  place: LinkPlace,
  linkText: string,
  hasCredits: boolean,
  linkTag: string,
): string {
  const link = `<${linkTag} href="/work/solid-notes">${linkText}</${linkTag}>`;
  const lines = ['<Card>'];
  lines.push(place === 'heading' ? `  <h3>${link}</h3>` : `  <h3>${TITLE}</h3>`);
  lines.push(`  <p>${DESCRIPTION}</p>`);
  if (hasCredits)
    lines.push('  <p>Made with <a href="https://solidproject.org">the Solid community</a></p>');
  if (place === 'data-card-link') lines.push(`  ${link}`);
  lines.push('</Card>');
  return lines.join('\n');
}

function getVueCode(template: string): string {
  return [
    '<script setup lang="ts">',
    "import Card from '@/components/ui/vue/card.vue';",
    "import CardLink from '@/components/ui/vue/card-link.vue';",
    '</script>',
    '',
    '<template>',
    template
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n'),
    '</template>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-work-card',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...markup.split('\n').map((line) => `    ${line}`),
    '  `,',
    '})',
    'export class WorkCard {}',
  ].join('\n');
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}
