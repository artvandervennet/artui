/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { RadioGroup } from '../../../components/radio-group/react/radio-group';

import type { ReactNode } from 'react';

const noop = (): void => {};

export function ValidUses(): ReactNode {
  return (
    <>
      {/* a legend, uncontrolled */}
      <RadioGroup legend="Delivery" defaultValue="standard">
        <RadioGroup.Option value="standard">Standard</RadioGroup.Option>
        <RadioGroup.Option value="express">Express</RadioGroup.Option>
      </RadioGroup>

      {/* an external heading, controlled, cards with descriptions and every string */}
      <RadioGroup
        aria-labelledby="delivery-title"
        aria-describedby="delivery-intro"
        name="delivery"
        value="standard"
        onValueChange={noop}
        hint="We ship from Ghent."
        required
        requiredMessage="Choose how we deliver."
        error="Express is sold out."
        variant="cards"
        orientation="horizontal"
        disabled
        className="delivery"
      >
        <RadioGroup.Option value="standard" description="3 to 5 working days" aria-describedby="note" className="x">
          Standard
        </RadioGroup.Option>
        <RadioGroup.Option value="express" disabled>
          <strong>Express</strong>
        </RadioGroup.Option>
      </RadioGroup>

      {/* only a listener */}
      <RadioGroup legend="Size" onValueChange={noop}>
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
        <RadioGroup.Option value="l">Large</RadioGroup.Option>
      </RadioGroup>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error: the group needs a name, a legend or aria-labelledby */}
      <RadioGroup>
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: an empty legend names nothing */}
      <RadioGroup legend="">
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: a legend and aria-labelledby name the group twice */}
      <RadioGroup legend="Size" aria-labelledby="size-title">
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: a controlled value without onValueChange can never change */}
      <RadioGroup legend="Size" value="s">
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: value and defaultValue disagree about who owns the choice */}
      <RadioGroup legend="Size" value="s" defaultValue="l" onValueChange={noop}>
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: an empty required message says nothing */}
      <RadioGroup legend="Size" required requiredMessage="">
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      {/* @ts-expect-error: an unknown variant */}
      <RadioGroup legend="Size" variant="chips">
        <RadioGroup.Option value="s">Small</RadioGroup.Option>
      </RadioGroup>

      <RadioGroup legend="Size">
        {/* @ts-expect-error: an option needs a visible name */}
        <RadioGroup.Option value="s" />
        {/* @ts-expect-error: an empty name says nothing */}
        <RadioGroup.Option value="m" children="" />
        {/* @ts-expect-error: an option needs a value */}
        <RadioGroup.Option>Large</RadioGroup.Option>
      </RadioGroup>
    </>
  );
}
