'use client';

import { getPageItems, Pagination } from '@artui/registry';
import { useEffect } from 'react';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSlider,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type Mode = 'links' | 'buttons';

const MODES: Mode[] = ['links', 'buttons'];
const HASH_PREFIX = 'playground-page-';
/** The URL of any page, for a page typed after pressing "…" between links. */
const PAGE_HREF = '?page={page}';

interface Settings {
  mode: Mode;
  page: number;
  pageCount: number;
  siblingCount: number;
  boundaryCount: number;
}

export function PaginationPlayground() {
  const [mode, setMode] = usePlaygroundState<Mode>('pagination:mode', 'links');
  const [page, setPage] = usePlaygroundState('pagination:page', 6);
  const [pageCount, setPageCount] = usePlaygroundState('pagination:pageCount', 12);
  const [siblingCount, setSiblingCount] = usePlaygroundState('pagination:siblingCount', 1);
  const [boundaryCount, setBoundaryCount] = usePlaygroundState('pagination:boundaryCount', 1);

  // The preview's links point at this page's hash, so following one moves the current page.
  useEffect(() => {
    function readHash(): void {
      if (location.hash.startsWith(`#${HASH_PREFIX}`))
        setPage(Number(location.hash.slice(HASH_PREFIX.length + 1)));
    }
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, [setPage]);

  const shownPage = Math.min(page, pageCount);
  const settings: Settings = { mode, page: shownPage, pageCount, siblingCount, boundaryCount };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    // Svelte reads braces in an attribute as an expression.
    svelte: markup.replace(`"${PAGE_HREF}"`, `{'${PAGE_HREF}'}`),
    angular: getAngularCode(markup),
  };
  const shared = {
    'aria-label': 'Playground pages',
    page: shownPage,
    pageCount,
    siblingCount,
    boundaryCount,
  } as const;

  return (
    <Playground
      name="PaginationPlayground"
      isStacked
      previewClass="bg-fd-card p-8 min-h-[140px] flex items-center justify-center"
      preview={
        <div className="w-full [&_nav]:mx-auto">
          {mode === 'links' ? (
            <Pagination {...shared} getHref={(target) => `#${HASH_PREFIX}${target}`} />
          ) : (
            <Pagination {...shared} onPageChange={setPage} />
          )}
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle label="mode" options={MODES} value={mode} onChange={setMode} />
          <PlaygroundSlider
            label="page"
            min={1}
            max={pageCount}
            value={shownPage}
            onChange={setPage}
          />
          <PlaygroundSlider
            label="pageCount"
            min={1}
            max={40}
            value={pageCount}
            onChange={setPageCount}
          />
          <PlaygroundSlider
            label="siblingCount"
            min={0}
            max={3}
            value={siblingCount}
            onChange={setSiblingCount}
          />
          <PlaygroundSlider
            label="boundaryCount"
            min={0}
            max={3}
            value={boundaryCount}
            onChange={setBoundaryCount}
          />
        </>
      }
    />
  );
}

function getReactCode(settings: Settings): string {
  const lines = [
    '<Pagination',
    '  aria-label="Pagination"',
    settings.mode === 'links' ? `  page={${settings.page}}` : '  page={page}',
    `  pageCount={${settings.pageCount}}`,
  ];
  if (settings.siblingCount !== 1) lines.push(`  siblingCount={${settings.siblingCount}}`);
  if (settings.boundaryCount !== 1) lines.push(`  boundaryCount={${settings.boundaryCount}}`);
  if (settings.mode === 'links') lines.push("  getHref={(page) => '?page=' + page}");
  else lines.push('  onPageChange={setPage}');
  lines.push('/>');
  if (settings.mode === 'buttons')
    lines.unshift(`const [page, setPage] = useState(${settings.page});`, '');
  return lines.join('\n');
}

function getVueCode(settings: Settings): string {
  const isButtons = settings.mode === 'buttons';
  const props = [
    '    aria-label="Pagination"',
    isButtons ? '    :page="page"' : `    :page="${settings.page}"`,
    `    :page-count="${settings.pageCount}"`,
  ];
  if (settings.siblingCount !== 1) props.push(`    :sibling-count="${settings.siblingCount}"`);
  if (settings.boundaryCount !== 1) props.push(`    :boundary-count="${settings.boundaryCount}"`);
  if (isButtons) props.push('    @page-change="page = $event"');
  else props.push(`    :get-href="(page) => '?page=' + page"`);
  return [
    '<script setup lang="ts">',
    ...(isButtons ? ["import { ref } from 'vue';", ''] : []),
    "import Pagination from '@/components/ui/vue/pagination.vue';",
    ...(isButtons ? ['', `const page = ref(${settings.page});`] : []),
    '</script>',
    '',
    '<template>',
    '  <Pagination',
    ...props,
    '  />',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const { mode, page, pageCount } = settings;
  const isLinks = mode === 'links';
  const control = (target: number, text: string, attributes: string): string =>
    isLinks
      ? `<a href="?page=${target}"${attributes}>${text}</a>`
      : `<button type="button"${attributes}>${text}</button>`;
  // Previous and Next keep their place at the ends: a disabled button, or an
  // empty span where a link would lead nowhere.
  const step = (target: number, rel: string, name: string): string => {
    const isOutside = target < 1 || target > pageCount;
    if (isLinks)
      return isOutside
        ? '<span aria-hidden="true"></span>'
        : control(target, '', ` rel="${rel}" aria-label="${name}"`);
    return control(target, '', ` aria-label="${name}"${isOutside ? ' aria-disabled="true"' : ''}`);
  };
  const lines = [
    `<artui-pagination page-count="${pageCount}"${isLinks ? ` page-href="${PAGE_HREF}"` : ''}>`,
    '  <nav aria-label="Pagination">',
    `    ${step(page - 1, 'prev', 'Previous page')}`,
    '    <ul>',
  ];
  for (const item of getPageItems(settings)) {
    if (item === 'gap') {
      lines.push('      <li>&hellip;</li>');
      continue;
    }
    const current = item === page ? ' aria-current="page"' : '';
    lines.push(
      `      <li>${control(item, String(item), ` aria-label="Page ${item}"${current}`)}</li>`,
    );
  }
  lines.push(
    '    </ul>',
    `    ${step(page + 1, 'next', 'Next page')}`,
    '  </nav>',
    '</artui-pagination>',
  );
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-results-pages',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class ResultsPages {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}
