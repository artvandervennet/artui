/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

/* eslint-disable react/no-children-prop -- the children prop is the form of link text TypeScript can check */

import type { ReactNode } from 'react';

import { Card } from '../../../components/card/react/card';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* The link text names the link. */}
      <Card className="project">
        <h3>
          <Card.Link href="/work/solid-notes">Solid notes</Card.Link>
        </h3>
        <p>A notes app.</p>
      </Card>

      {/* aria-label for a link without text. */}
      <Card>
        <h3>
          <Card.Link href="/work/solid-notes" aria-label="Solid notes" />
        </h3>
      </Card>

      {/* aria-labelledby pointing at the heading. */}
      <Card>
        <h3 id="solid-notes-title">Solid notes</h3>
        <Card.Link href="/work/solid-notes" aria-labelledby="solid-notes-title" />
      </Card>

      {/* A vague text made specific. */}
      <Card>
        <h3>Solid notes</h3>
        <Card.Link href="/work/solid-notes" target="_blank" rel="me">
          Read more about Solid notes
        </Card.Link>
      </Card>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      <Card>
        {/* @ts-expect-error no name: text, aria-label or aria-labelledby is required */}
        <Card.Link href="/work/solid-notes" />
      </Card>

      {/* NOTE: TypeScript types JSX text as plain string, so a vague text
          between the tags (<Card.Link>Read more</Card.Link>) is left to the
          element's runtime check. The children prop is checked. */}
      <Card>
        {/* @ts-expect-error a vague text does not say where the link goes */}
        <Card.Link href="/work/solid-notes" children="Read more" />
      </Card>

      <Card>
        {/* @ts-expect-error a vague aria-label */}
        <Card.Link href="/work/solid-notes" aria-label="Learn more" />
      </Card>

      <Card>
        {/* @ts-expect-error a placeholder aria-label */}
        <Card.Link href="/work/solid-notes" aria-label="" />
      </Card>

      <Card>
        {/* @ts-expect-error text and aria-label together: aria-label would hide the text */}
        <Card.Link href="/work/solid-notes" aria-label="Solid notes">
          Solid notes
        </Card.Link>
      </Card>

      <Card>
        {/* @ts-expect-error href is required: a link without one is not a link */}
        <Card.Link>Solid notes</Card.Link>
      </Card>

      <Card>
        {/* @ts-expect-error the link must stay in the Tab order */}
        <Card.Link href="/work/solid-notes" tabIndex={-1}>
          Solid notes
        </Card.Link>
      </Card>

      {/* @ts-expect-error the card takes no focus: the link does */}
      <Card tabIndex={0}>
        <h3>
          <Card.Link href="/work/solid-notes">Solid notes</Card.Link>
        </h3>
      </Card>

      {/* @ts-expect-error the card has no role: it is not a link of its own */}
      <Card role="link">
        <h3>
          <Card.Link href="/work/solid-notes">Solid notes</Card.Link>
        </h3>
      </Card>
    </>
  );
}
