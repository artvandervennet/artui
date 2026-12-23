import { promises as fs } from 'node:fs';
import path from 'node:path';

import { TOC, TOCPopover } from 'fumadocs-ui/layouts/notebook/page/slots/toc';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/page';
import { notFound, redirect } from 'next/navigation';

import { PageActions } from '@/components/docs/page-actions';
import { PageTabTocProvider, type TabTocItem } from '@/components/docs/page-tab-toc-provider';
import {
  getComponentFeedPath,
  getComponentFeedTitle,
  RELEASES_FEED_PATH,
  RELEASES_FEED_TITLE,
} from '@/lib/feed';
import { getHeadingTabs } from '@/lib/page-tabs';
import { SITE_IMAGE_ALT, SITE_NAME, SITE_URL, toJsonLd } from '@/lib/site';
import { source } from '@/lib/source';
import { getMDXComponents } from '@/mdx-components';

const FOLDER_REDIRECTS: Record<string, string> = {
  '': '/docs/getting-started',
  components: '/docs/components/accordion',
};

const REPO_BLOB_BASE = 'https://github.com/artvandervennet/artui/blob/main';
const DOCS_CONTENT_DIR = path.join(process.cwd(), 'content', 'docs');

async function readMarkdownSource(slug: string[]): Promise<string> {
  const candidates = [
    `${path.join(DOCS_CONTENT_DIR, ...slug)}.mdx`,
    path.join(DOCS_CONTENT_DIR, ...slug, 'index.mdx'),
  ];
  for (const file of candidates) {
    try {
      return await fs.readFile(file, 'utf8');
    } catch {}
  }
  return '';
}

function getSourceUrl(slug: string[]): string | undefined {
  if (slug[0] !== 'components' || !slug[1]) return undefined;
  const name = slug[1];
  return `${REPO_BLOB_BASE}/registry/components/${name}/react/${name}.tsx`;
}

function getFeedPath(slug: string[]): string | undefined {
  if (slug[0] !== 'components' || !slug[1]) return undefined;
  return getComponentFeedPath(slug[1]);
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const key = (slug ?? []).join('/');
  const folderRedirect = FOLDER_REDIRECTS[key];
  if (folderRedirect) redirect(folderRedirect);
  const page = source.getPage(slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdown = await readMarkdownSource(slug ?? []);
  const sourceUrl = getSourceUrl(slug ?? []);
  const feedPath = getFeedPath(slug ?? []);
  const toc = withTabs(page.data.toc, markdown);
  const jsonLd = toJsonLd({
    '@type': 'TechArticle',
    headline: page.data.title,
    description: page.data.description,
    url: `${SITE_URL}${page.url}`,
    inLanguage: 'en',
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
  });

  return (
    <DocsPage
      toc={toc}
      full={page.data.full}
      tableOfContent={{ style: 'clerk' }}
      slots={{ toc: { provider: PageTabTocProvider, main: TOC, popover: TOCPopover } }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <DocsTitle>{page.data.title}</DocsTitle>
        <PageActions markdown={markdown} sourceUrl={sourceUrl} feedPath={feedPath} />
      </div>
      <DocsDescription>{page.data.description}</DocsDescription>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: structured data built from the page's own front matter, escaped by toJsonLd */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <DocsBody>
        <MDX components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

// On a page with <PageTabs>, each item of the table of contents learns its tab, so the list can
// show only the open tab's headings. The headings and the items come in the same order.
function withTabs(toc: TabTocItem[], markdown: string): TabTocItem[] {
  const tabs = getHeadingTabs(markdown);
  if (tabs.length !== toc.length || tabs.every((tab) => tab === undefined)) return toc;
  return toc.map((item, index) => ({ ...item, tab: tabs[index] }));
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const key = (slug ?? []).join('/');
  if (FOLDER_REDIRECTS[key]) return {};
  const page = source.getPage(slug);
  if (!page) notFound();
  const feedPath = getFeedPath(slug ?? []);
  const feeds = [{ url: RELEASES_FEED_PATH, title: RELEASES_FEED_TITLE }];
  if (feedPath) feeds.push({ url: feedPath, title: getComponentFeedTitle(page.data.title) });
  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      // One address per page: ?tab= and ?framework= show the same document.
      canonical: page.url,
      // A page that sets alternates does not inherit the site's feed, so it is named again.
      types: { 'application/rss+xml': feeds },
    },
    openGraph: {
      type: 'article',
      siteName: SITE_NAME,
      title: `${page.data.title} - ${SITE_NAME}`,
      description: page.data.description,
      url: page.url,
      // A page that sets openGraph does not inherit the site's image, so it is named again.
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: SITE_IMAGE_ALT }],
    },
  };
}
