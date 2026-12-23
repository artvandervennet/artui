/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { Breadcrumb } from '../../../components/breadcrumb/react/breadcrumb';

const items = (
  <>
    <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
    <Breadcrumb.Item href="/guides" current>
      Guides
    </Breadcrumb.Item>
  </>
);

export function ValidUses(): ReactNode {
  return (
    <>
      <Breadcrumb aria-label="Breadcrumb">{items}</Breadcrumb>
      <Breadcrumb aria-label="Kruimelpad" collapse className="trail">
        {items}
      </Breadcrumb>
      <Breadcrumb aria-labelledby="trail-title">{items}</Breadcrumb>
      <Breadcrumb aria-label="Breadcrumb">
        <Breadcrumb.Item href="/" className="home">
          Home
        </Breadcrumb.Item>
        <Breadcrumb.Item href="/guides">Guides</Breadcrumb.Item>
      </Breadcrumb>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a trail needs a name: aria-label or aria-labelledby */}
      <Breadcrumb>{items}</Breadcrumb>

      {/* @ts-expect-error aria-label and aria-labelledby together: keep one */}
      <Breadcrumb aria-label="Breadcrumb" aria-labelledby="trail-title">
        {items}
      </Breadcrumb>

      {/* @ts-expect-error an empty name says nothing */}
      <Breadcrumb aria-label="">{items}</Breadcrumb>

      {/* @ts-expect-error "Navigation" repeats the role screen readers already announce */}
      <Breadcrumb aria-label="Navigation">{items}</Breadcrumb>

      <Breadcrumb aria-label="Breadcrumb">
        {/* @ts-expect-error every step is a link: href is required */}
        <Breadcrumb.Item>Home</Breadcrumb.Item>
        {/* @ts-expect-error a link needs text */}
        <Breadcrumb.Item href="/guides" />
        {/* NOTE: TypeScript types JSX text as plain string, so an empty text
            between the tags is left to the element's runtime check. The
            children prop is checked. */}
        {/* @ts-expect-error an empty text says nothing */}
        <Breadcrumb.Item href="/guides" children="" />
        {/* @ts-expect-error the text is the name, so it is a string */}
        <Breadcrumb.Item href="/guides">
          <span>Guides</span>
        </Breadcrumb.Item>
        {/* @ts-expect-error current sets aria-current */}
        <Breadcrumb.Item href="/guides" aria-current="page">
          Guides
        </Breadcrumb.Item>
      </Breadcrumb>
    </>
  );
}
