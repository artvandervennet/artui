/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { SkipLink } from '../../../components/skip-link/react/skip-link';

export function ValidUses(): ReactNode {
  return (
    <>
      <SkipLink href="#main">Skip to main content</SkipLink>
      <SkipLink href="#zoeken" className="skip">
        Naar zoeken
      </SkipLink>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a skip link leads to a part of this page: href is a fragment */}
      <SkipLink href="/main">Skip to main content</SkipLink>

      {/* @ts-expect-error "#" leads nowhere */}
      <SkipLink href="#">Skip to main content</SkipLink>

      {/* @ts-expect-error href is required */}
      <SkipLink>Skip to main content</SkipLink>

      {/* @ts-expect-error a link needs text */}
      <SkipLink href="#main" />

      {/* NOTE: TypeScript types JSX text as plain string, so a vague text
          between the tags is left to the element's runtime check. The
          children prop is checked. */}
      {/* @ts-expect-error an empty text says nothing */}
      <SkipLink href="#main" children="" />

      {/* @ts-expect-error "Skip" does not say where it leads */}
      <SkipLink href="#main" children="Skip" />

      {/* @ts-expect-error the text is the name, so it is a string */}
      <SkipLink href="#main">
        <span>Skip to main content</span>
      </SkipLink>
    </>
  );
}
