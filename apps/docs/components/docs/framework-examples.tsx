import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';

import { FrameworkFallbackNotes } from '@/components/docs/framework-fallback-notes';
import { FRAMEWORKS, type Framework, isFramework } from '@/lib/framework';

/**
 * Per-framework content in MDX. Every variant is in the server HTML, and CSS
 * shows the one for `data-framework` on <html> ("Framework examples" in
 * app/global.css), so switching needs no script and readers without
 * JavaScript get the HTML variant.
 *
 *   <Only framework="react">…</Only>                  prose or code for React only
 *   <Only framework="html vue svelte angular">…</Only> one variant for several
 *
 * <FrameworkExamples> groups variants of one example and falls back to the
 * HTML variant, with a note, for a framework it has no variant for.
 */
export function Only({ framework, children }: { framework: string; children: ReactNode }) {
  const frameworks = parseFrameworks(framework);
  for (const child of Children.toArray(children)) {
    if (isHeading(child)) {
      // The table of contents is built from every heading, so one shown for
      // a single framework would leave dead links for the others.
      throw new Error(
        `<Only framework="${framework}"> holds a heading. Put headings outside <Only>.`,
      );
    }
  }
  return <div data-framework-variant={frameworks.join(' ')}>{children}</div>;
}

export function FrameworkExamples({ children }: { children: ReactNode }) {
  const covered = new Set<Framework>();
  for (const child of Children.toArray(children)) {
    if (!isOnlyElement(child)) {
      throw new Error(
        '<FrameworkExamples> holds something other than <Only>. Wrap each variant in <Only framework="…">.',
      );
    }
    for (const framework of parseFrameworks(child.props.framework)) {
      if (covered.has(framework)) {
        throw new Error(`<FrameworkExamples> has two variants for "${framework}".`);
      }
      covered.add(framework);
    }
  }
  if (!covered.has('html')) {
    throw new Error(
      '<FrameworkExamples> needs a variant for "html": it is shown for any framework without one.',
    );
  }

  return (
    <div className="framework-examples" data-has={[...covered].join(' ')}>
      <FrameworkFallbackNotes covered={covered} fallback="html" />
      {children}
    </div>
  );
}

function parseFrameworks(value: string): Framework[] {
  const names = value.split(/\s+/).filter(Boolean);
  const unknown = names.find((name) => !isFramework(name));
  if (names.length === 0 || unknown !== undefined) {
    throw new Error(`framework="${value}" is not a list of ${FRAMEWORKS.join(', ')}.`);
  }
  return names.filter(isFramework);
}

function isOnlyElement(node: ReactNode): node is ReactElement<{ framework: string }> {
  return isValidElement(node) && node.type === Only;
}

const HEADING_COMPONENTS: unknown[] = [
  defaultMdxComponents.h1,
  defaultMdxComponents.h2,
  defaultMdxComponents.h3,
  defaultMdxComponents.h4,
  defaultMdxComponents.h5,
  defaultMdxComponents.h6,
];

function isHeading(node: ReactNode): boolean {
  return isValidElement(node) && HEADING_COMPONENTS.includes(node.type);
}
