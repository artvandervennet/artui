import type { ReactNode } from 'react';

export function Do({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="not-prose my-5">
      <p className="m-0 mb-2 flex items-baseline gap-2 text-sm font-medium text-fd-foreground">
        {/* A word and a mark, not colour alone: Do and Don't blocks sit in one list. */}
        <span className="inline-flex shrink-0 items-center gap-1 text-fd-success">
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m3 8.5 3.5 3.5L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Do
        </span>
        {title}
      </p>
      <div className="[&_pre]:my-0">{children}</div>
    </section>
  );
}
