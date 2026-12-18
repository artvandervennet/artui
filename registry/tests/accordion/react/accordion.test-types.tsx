/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile (because @ts-expect-error
 * without an error is itself an error).
 */

import type { ReactNode } from 'react';

import { Accordion } from '../../../components/accordion/react/accordion';

const item = (
  <Accordion.Item value="shipping">
    <Accordion.Header>
      <Accordion.Trigger>Shipping</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Orders ship within two days.</Accordion.Panel>
  </Accordion.Item>
);

const panel = <Accordion.Panel>Orders ship within two days.</Accordion.Panel>;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* Single mode is the default. */}
      <Accordion headingLevel={3}>{item}</Accordion>

      {/* Controlled single mode: one value in, one value out. */}
      <Accordion headingLevel={2} type="single" value="shipping" onValueChange={(value: string) => value}>
        {item}
      </Accordion>

      {/* Multiple mode: a list in, a list out. */}
      <Accordion headingLevel={6} type="multiple" defaultValue={['shipping']} onValueChange={(value: string[]) => value}>
        {item}
      </Accordion>

      {/* A disabled item. */}
      <Accordion headingLevel={3}>
        <Accordion.Item value="returns" disabled>
          <Accordion.Header>
            <Accordion.Trigger>Returns</Accordion.Trigger>
          </Accordion.Header>
          {panel}
        </Accordion.Item>
      </Accordion>

      {/* A trigger named by aria-label or aria-labelledby instead of text. */}
      <Accordion.Trigger aria-label="Shipping" />
      <Accordion.Trigger aria-labelledby="shipping-label" />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error headingLevel is required: only the page knows its outline */}
      <Accordion>{item}</Accordion>

      {/* @ts-expect-error h1 is the page title, not an accordion item */}
      <Accordion headingLevel={1}>{item}</Accordion>

      {/* @ts-expect-error there is no h7 */}
      <Accordion headingLevel={7}>{item}</Accordion>

      {/* @ts-expect-error type is "single" or "multiple" */}
      <Accordion headingLevel={3} type="many">{item}</Accordion>

      {/* @ts-expect-error single mode takes one value, not a list */}
      <Accordion headingLevel={3} value={['shipping']}>{item}</Accordion>

      {/* @ts-expect-error multiple mode takes a list, not one value */}
      <Accordion headingLevel={3} type="multiple" value="shipping">{item}</Accordion>

      {/* @ts-expect-error single mode reports one value, not a list */}
      <Accordion headingLevel={3} onValueChange={(value: string[]) => value}>{item}</Accordion>

      {/* @ts-expect-error multiple mode reports a list, not one value */}
      <Accordion headingLevel={3} type="multiple" onValueChange={(value: string) => value}>{item}</Accordion>

      {/* @ts-expect-error every item needs a value */}
      <Accordion.Item>{panel}</Accordion.Item>

      {/* @ts-expect-error a trigger needs an accessible name */}
      <Accordion.Trigger />

      {/* @ts-expect-error a trigger takes one name source, not text and aria-label */}
      <Accordion.Trigger aria-label="Shipping">Shipping</Accordion.Trigger>

      {/* @ts-expect-error a trigger takes one name source, not aria-label and aria-labelledby */}
      <Accordion.Trigger aria-label="Shipping" aria-labelledby="shipping-label" />

      {/* @ts-expect-error a trigger's name is text, not markup */}
      <Accordion.Trigger><span>Shipping</span></Accordion.Trigger>
    </>
  );
}
