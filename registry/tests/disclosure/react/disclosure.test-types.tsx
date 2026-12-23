/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { Disclosure } from '../../../components/disclosure/react/disclosure';

const content = <p>Colour and size</p>;

export function ValidUses(): ReactNode {
  return (
    <>
      <Disclosure summary="Show filters">{content}</Disclosure>
      <Disclosure summary="Show more" openSummary="Show less" defaultOpen>
        {content}
      </Disclosure>
      <Disclosure summary="Show filters" open onOpenChange={(open: boolean) => open}>
        {content}
      </Disclosure>
      <Disclosure summary="Shipping" name="faq">
        {content}
      </Disclosure>
      <Disclosure summary="Filters" headingLevel={3} className="filters">
        {content}
      </Disclosure>
      <Disclosure
        summary={
          <span>
            <img src="/ana.png" alt="" /> Ana
          </span>
        }
      >
        {content}
      </Disclosure>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the toggle needs a summary that says what it shows */}
      <Disclosure>{content}</Disclosure>

      {/* @ts-expect-error a summary is text or one element, not a list */}
      <Disclosure summary={['Show', 'filters']}>{content}</Disclosure>

      {/* @ts-expect-error h1 is the page title, not a section toggle */}
      <Disclosure summary="Filters" headingLevel={1}>{content}</Disclosure>

      {/* @ts-expect-error there is no h7 */}
      <Disclosure summary="Filters" headingLevel={7}>{content}</Disclosure>

      {/* @ts-expect-error a name group needs <details>, which the heading shape is not */}
      <Disclosure summary="Filters" headingLevel={3} name="faq">{content}</Disclosure>

      {/* @ts-expect-error onOpenChange receives the new state */}
      <Disclosure summary="Show filters" onOpenChange={(open: string) => open}>{content}</Disclosure>
    </>
  );
}
