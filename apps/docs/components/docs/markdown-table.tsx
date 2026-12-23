import type { ComponentProps } from 'react';

/**
 * A Markdown table, such as the Events and Styling tables of a component page. Drawn like the
 * tables of <RegistryApi>: rules between rows only, none between columns. It wraps instead of
 * scrolling sideways, so a narrow screen gets no scroll region that the keyboard cannot reach:
 * there the columns get equal widths and long code breaks where it must.
 */
export function MarkdownTable(props: ComponentProps<'table'>) {
  return (
    <div className="prose-no-margin my-6">
      <table
        {...props}
        className="w-full max-sm:table-fixed [&_:is(th,td)]:border-s-0 [&_code]:break-words [&_th]:text-left"
      />
    </div>
  );
}
