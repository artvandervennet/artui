import { notFound } from 'next/navigation';

import { PREVIEWS } from '@/components/preview/previews';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PREVIEWS).map((name) => ({ name }));
}

export default async function PreviewPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const Preview = PREVIEWS[name];
  if (!Preview) notFound();

  // A playground lays out its own stage; a demo gets the stage every example has.
  if (name.endsWith('Playground')) return <Preview />;
  return (
    <div className="box-border flex min-h-28 flex-wrap items-center justify-center gap-4 p-6">
      <Preview />
    </div>
  );
}
