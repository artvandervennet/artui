import { getReleasesFeed } from '@/lib/feed';

export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(getReleasesFeed(), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
