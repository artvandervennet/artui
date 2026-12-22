import { listComponentSlugs, loadFullSources } from '@/lib/stackblitz/full-source';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return listComponentSlugs().map((slug) => ({ slug }));
}

/** The complete example files of a component page, which the StackBlitz button fetches on click. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return Response.json(loadFullSources(slug));
}
