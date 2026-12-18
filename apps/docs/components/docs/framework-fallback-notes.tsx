import { FRAMEWORK_LABELS, FRAMEWORKS, type Framework } from '@/lib/framework';

/**
 * One line per framework a group of examples has no variant for. CSS shows
 * the line for the selected framework, next to the `fallback` variant.
 */
export function FrameworkFallbackNotes({
  covered,
  fallback,
}: {
  covered: ReadonlySet<Framework>;
  fallback: Framework;
}) {
  return FRAMEWORKS.filter((framework) => !covered.has(framework)).map((framework) => (
    <p key={framework} className="framework-fallback" data-framework-fallback={framework}>
      There is no {FRAMEWORK_LABELS[framework]} version of this example yet. This is the{' '}
      {FRAMEWORK_LABELS[fallback]} version.
    </p>
  ));
}
