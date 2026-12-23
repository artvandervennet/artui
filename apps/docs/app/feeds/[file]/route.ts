import { getComponentFeed, getComponentSlugs } from '@/lib/feed';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams(): { file: string }[] {
  return getComponentSlugs().map((slug) => ({ file: `${slug}.xml` }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
): Promise<Response> {
  const { file } = await params;
  const feed = getComponentFeed(file.replace(/\.xml$/, ''));
  if (!feed) return new Response('Not found', { status: 404 });
  return new Response(feed, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
