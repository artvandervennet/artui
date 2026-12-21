/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { OptionGroup } from '../../../components/option-group/react/option-group';

import type { ReactNode } from 'react';

const noop = (): void => {};
const onDelivery = (value: string): void => void value;
const onToppings = (value: string[]): void => void value;
const title: string = 'Wool socks';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* one choice: a legend, uncontrolled */}
      <OptionGroup legend="Delivery" defaultValue="standard">
        <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
        <OptionGroup.Option value="express">Express</OptionGroup.Option>
      </OptionGroup>

      {/* one choice: an external heading, controlled, cards with descriptions and every string */}
      <OptionGroup
        aria-labelledby="delivery-title"
        aria-describedby="delivery-intro"
        name="delivery"
        value="standard"
        onValueChange={onDelivery}
        hint="We ship from Ghent."
        required
        requiredMessage="Choose how we deliver."
        error="Express is sold out."
        variant="cards"
        orientation="horizontal"
        disabled
        className="delivery"
      >
        <OptionGroup.Option value="standard" description="3 to 5 working days" aria-describedby="note" className="x">
          Standard
        </OptionGroup.Option>
        <OptionGroup.Option value="express" disabled>
          <strong>Express</strong>
        </OptionGroup.Option>
      </OptionGroup>

      {/* one choice: only a listener, and multiple={false} spelled out */}
      <OptionGroup legend="Size" multiple={false} onValueChange={noop}>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
        <OptionGroup.Option value="l">Large</OptionGroup.Option>
      </OptionGroup>

      {/* several choices: a legend and options */}
      <OptionGroup legend="Toppings" multiple>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* several choices: controlled, with every prop */}
      <OptionGroup
        legend="Toppings"
        multiple
        name="toppings"
        value={['ham']}
        onValueChange={onToppings}
        hint="Choose any."
        error="We are out of ham."
        required
        min={1}
        minMessage="Kies er minstens {min}."
        maxMessage="Kies er hoogstens {max}."
        variant="cards"
        orientation="horizontal"
        disabled
        className="toppings"
      >
        <OptionGroup.Option value="ham" description="From the farm" disabled className="option">
          Ham
        </OptionGroup.Option>
      </OptionGroup>

      {/* several choices: a readonly value */}
      <OptionGroup legend="Toppings" multiple value={['ham'] as const} onValueChange={noop}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* several choices: max with a hint */}
      <OptionGroup legend="Toppings" multiple max={2} hint="Choose up to 2." defaultValue={['ham']}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* several choices: select-all, renamed */}
      <OptionGroup legend="Wishes" multiple selectAll selectAllLabel="Alles kiezen">
        <OptionGroup.Option value="1">{title}</OptionGroup.Option>
      </OptionGroup>

      {/* a rich label in one fragment */}
      <OptionGroup legend="Wishes" multiple>
        <OptionGroup.Option value="1">
          <>
            <img src="/socks.jpg" alt="" />
            <span>{title}</span>
          </>
        </OptionGroup.Option>
      </OptionGroup>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error: the group needs a name, a legend or aria-labelledby */}
      <OptionGroup>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: an empty legend names nothing */}
      <OptionGroup legend="">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: an empty legend names nothing, with multiple too */}
      <OptionGroup legend="" multiple>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: a legend and aria-labelledby name the group twice */}
      <OptionGroup legend="Size" aria-labelledby="size-title">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: a controlled value without onValueChange can never change */}
      <OptionGroup legend="Size" value="s">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: a controlled value without onValueChange can never change, with multiple too */}
      <OptionGroup legend="Toppings" multiple value={['ham']}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: value and defaultValue disagree about who owns the choice */}
      <OptionGroup legend="Size" value="s" defaultValue="l" onValueChange={noop}>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: an empty required message says nothing */}
      <OptionGroup legend="Size" required requiredMessage="">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: an unknown variant */}
      <OptionGroup legend="Size" variant="chips">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: one choice holds a string, not a list */}
      <OptionGroup legend="Size" value={['s']} onValueChange={noop}>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: several choices hold a list, not a string */}
      <OptionGroup legend="Toppings" multiple value="ham" onValueChange={noop}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: a listener for one choice receives a string */}
      <OptionGroup legend="Toppings" multiple onValueChange={onDelivery}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: a listener for several choices receives a list */}
      <OptionGroup legend="Size" onValueChange={onToppings}>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: min counts boxes, so it needs multiple */}
      <OptionGroup legend="Size" min={1}>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: max counts boxes, so it needs multiple */}
      <OptionGroup legend="Size" max={1} hint="Choose one.">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: minMessage needs multiple */}
      <OptionGroup legend="Size" minMessage="Kies er minstens {min}.">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: maxMessage needs multiple */}
      <OptionGroup legend="Size" maxMessage="Kies er hoogstens {max}.">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: select-all needs multiple: radios allow one choice */}
      <OptionGroup legend="Size" selectAll>
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: selectAllLabel needs multiple */}
      <OptionGroup legend="Size" selectAllLabel="Alles kiezen">
        <OptionGroup.Option value="s">Small</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: requiredMessage is for one choice; with multiple, minMessage says it */}
      <OptionGroup legend="Toppings" multiple required requiredMessage="Choose a topping.">
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: max needs a hint that says it up front */}
      <OptionGroup legend="Toppings" multiple max={2}>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      {/* @ts-expect-error: select-all would tick more boxes than max allows */}
      <OptionGroup legend="Toppings" multiple max={2} hint="Choose up to 2." selectAll>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      </OptionGroup>

      <OptionGroup legend="Size">
        {/* @ts-expect-error: an option needs a visible name */}
        <OptionGroup.Option value="s" />
        {/* @ts-expect-error: an empty name says nothing */}
        <OptionGroup.Option value="m" children="" />
        {/* @ts-expect-error: a placeholder is no name */}
        <OptionGroup.Option value="l" children="image" />
        {/* @ts-expect-error: an option needs a value */}
        <OptionGroup.Option>Large</OptionGroup.Option>
      </OptionGroup>
    </>
  );
}
