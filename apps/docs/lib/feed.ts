import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { marked } from 'marked';

import { GITHUB_URL, SITE_NAME, SITE_URL } from '@/lib/site';
import { source } from '@/lib/source';

/**
 * The RSS feeds: one of every registry release, and one per component with the releases that
 * added it or changed its files. Built from files in the repo, so a build without git history
 * gives the same feed: the changelog Changesets writes has the text, and the registry snapshot
 * of each release (public/registry/v<version>/registry.json) says which components it touched.
 */

export const RELEASES_FEED_PATH = '/feed.xml';
export const RELEASES_FEED_TITLE = `${SITE_NAME} releases`;

const CHANGELOG_FILE = path.join(process.cwd(), '..', '..', 'registry', 'CHANGELOG.md');
const SNAPSHOT_DIR = path.join(process.cwd(), 'public', 'registry');
const CHANGELOG_URL = `${GITHUB_URL}/blob/main/registry/CHANGELOG.md`;
const NAMES_IN_A_TITLE = 4;

interface Snapshot {
  version: string;
  generatedAt: string;
  components: { name: string; fileContents: { path: string; content: string }[] }[];
}

interface Release {
  version: string;
  date: Date;
  /** Component names, as the registry spells them. */
  added: string[];
  changed: string[];
  notesHtml: string;
}

interface FeedItem {
  title: string;
  link: string;
  guid: string;
  date: Date;
  categories: string[];
  html: string;
}

export function getComponentSlugs(): string[] {
  return source
    .getPages()
    .filter((page) => page.slugs[0] === 'components' && page.slugs.length === 2)
    .map((page) => page.slugs[1] as string);
}

export function getComponentFeedPath(slug: string): string {
  return `/feeds/${slug}.xml`;
}

export function getComponentFeedTitle(pageTitle: string): string {
  return `${SITE_NAME} ${pageTitle}: changes`;
}

export function getReleasesFeed(): string {
  const items = getReleases().map((release) => ({
    title: getReleaseTitle(release),
    link: `${CHANGELOG_URL}#${release.version.replaceAll('.', '')}`,
    guid: `artui-registry-${release.version}`,
    date: release.date,
    categories: [...release.added, ...release.changed],
    html: release.notesHtml,
  }));
  return toRss({
    title: RELEASES_FEED_TITLE,
    description:
      'Every release of the Artui registry: new components and changes to existing ones.',
    link: `${SITE_URL}/docs/getting-started`,
    path: RELEASES_FEED_PATH,
    items,
  });
}

/** The feed of one component, or undefined when the docs have no page for the slug. */
export function getComponentFeed(slug: string): string | undefined {
  const page = source.getPage(['components', slug]);
  if (!page) return undefined;
  const pageUrl = `${SITE_URL}${page.url}`;
  const items = getReleases().flatMap((release) => {
    const isAdded = release.added.some((name) => toSlug(name) === slug);
    const isChanged = release.changed.some((name) => toSlug(name) === slug);
    if (!isAdded && !isChanged) return [];
    const event = isAdded ? 'added' : 'changed';
    return {
      title: `${page.data.title} ${event} in ${release.version}`,
      link: pageUrl,
      guid: `artui-${slug}-${release.version}`,
      date: release.date,
      categories: [],
      // The changelog is prose per change, not per component, so the whole release is given.
      html: `<p>Release ${release.version} ${event} ${page.data.title}. Its notes cover every component:</p>${release.notesHtml}`,
    };
  });
  return toRss({
    title: getComponentFeedTitle(page.data.title),
    description: `Releases of the Artui registry that added ${page.data.title} or changed its files.`,
    link: pageUrl,
    path: getComponentFeedPath(slug),
    items,
  });
}

/** Newest first. */
function getReleases(): Release[] {
  const notes = readChangelog();
  const snapshots = readSnapshots();
  const releases = snapshots.map((snapshot, index) => {
    const previous = new Map(snapshots[index - 1]?.components.map((c) => [c.name, getOwnFiles(c)]));
    const added = snapshot.components.filter((c) => !previous.has(c.name));
    const changed = snapshot.components.filter(
      (c) => previous.has(c.name) && previous.get(c.name) !== getOwnFiles(c),
    );
    return {
      version: snapshot.version,
      date: new Date(snapshot.generatedAt),
      added: added.map((c) => c.name),
      changed: changed.map((c) => c.name),
      notesHtml: marked.parse(notes.get(snapshot.version) ?? '', { async: false }),
    };
  });
  // A snapshot is written again when its release is built again, so an old one can carry a
  // later date than its successor. A release is never newer than the one after it.
  for (let index = releases.length - 2; index >= 0; index--) {
    const next = releases[index + 1] as Release;
    const release = releases[index] as Release;
    if (release.date > next.date) release.date = next.date;
  }
  return releases.reverse();
}

// Without the helpers in lib/ that every component ships: a fix in one of those would put
// every component in the release, and its feed would say nothing about the component.
function getOwnFiles(component: Snapshot['components'][number]): string {
  return JSON.stringify(component.fileContents.filter((file) => !file.path.startsWith('lib/')));
}

/** Oldest first. */
function readSnapshots(): Snapshot[] {
  return readdirSync(SNAPSHOT_DIR)
    .map(
      (dir) =>
        JSON.parse(readFileSync(path.join(SNAPSHOT_DIR, dir, 'registry.json'), 'utf8')) as Snapshot,
    )
    .sort((a, b) => a.version.localeCompare(b.version, 'en', { numeric: true }));
}

/** The notes of each version, as the markdown under its `## <version>` heading. */
function readChangelog(): Map<string, string> {
  const notes = new Map<string, string>();
  const sections = readFileSync(CHANGELOG_FILE, 'utf8').split(/^## /m).slice(1);
  for (const section of sections) {
    const lineEnd = section.indexOf('\n');
    // Changesets starts each change with the hash of its commit, which says nothing to a reader.
    const body = section.slice(lineEnd).replace(/^- [0-9a-f]{7}: /gm, '- ');
    notes.set(section.slice(0, lineEnd).trim(), body);
  }
  return notes;
}

function getReleaseTitle(release: Release): string {
  const parts = [
    listNames(
      release.added,
      (list) => `new ${list}`,
      (count) => `${count} new components`,
    ),
    listNames(
      release.changed,
      (list) => `changes to ${list}`,
      (count) => `changes to ${count} components`,
    ),
  ].filter(Boolean);
  const title = `${SITE_NAME} registry ${release.version}`;
  return parts.length > 0 ? `${title}: ${parts.join(', ')}` : title;
}

function listNames(
  names: string[],
  nameThem: (list: string) => string,
  countThem: (count: number) => string,
): string {
  if (names.length === 0) return '';
  if (names.length > NAMES_IN_A_TITLE) return countThem(names.length);
  return nameThem(new Intl.ListFormat('en', { type: 'conjunction' }).format(names));
}

function toSlug(name: string): string {
  return name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase();
}

function toRss(feed: {
  title: string;
  description: string;
  link: string;
  path: string;
  items: FeedItem[];
}): string {
  const newest = feed.items[0]?.date;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    `<title>${escapeXml(feed.title)}</title>`,
    `<link>${escapeXml(feed.link)}</link>`,
    `<description>${escapeXml(feed.description)}</description>`,
    '<language>en</language>',
    `<atom:link href="${escapeXml(SITE_URL + feed.path)}" rel="self" type="application/rss+xml"/>`,
    newest ? `<lastBuildDate>${newest.toUTCString()}</lastBuildDate>` : '',
    ...feed.items.map((item) =>
      [
        '<item>',
        `<title>${escapeXml(item.title)}</title>`,
        `<link>${escapeXml(item.link)}</link>`,
        // Not the link: a reader tells items apart by the guid, and the link of a component's
        // items is the same page every time.
        `<guid isPermaLink="false">${escapeXml(item.guid)}</guid>`,
        `<pubDate>${item.date.toUTCString()}</pubDate>`,
        ...item.categories.map((category) => `<category>${escapeXml(category)}</category>`),
        `<description><![CDATA[${item.html.replaceAll(']]>', ']]]]><![CDATA[>')}]]></description>`,
        '</item>',
      ].join('\n'),
    ),
    '</channel>',
    '</rss>',
    '',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
