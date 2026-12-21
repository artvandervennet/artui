/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { CheckboxGroup } from '../../../components/checkbox-group/react/checkbox-group';

import type { ReactNode } from 'react';

const noop = (): void => {};
const title: string = 'Wool socks';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* a legend and options */}
      <CheckboxGroup legend="Toppings">
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* controlled, with every prop */}
      <CheckboxGroup
        legend="Toppings"
        name="toppings"
        value={['ham']}
        onValueChange={noop}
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
        <CheckboxGroup.Option value="ham" description="From the farm" disabled className="option">
          Ham
        </CheckboxGroup.Option>
      </CheckboxGroup>

      {/* max with a hint */}
      <CheckboxGroup legend="Toppings" max={2} hint="Choose up to 2." defaultValue={['ham']}>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* select-all, renamed */}
      <CheckboxGroup legend="Wishes" selectAll selectAllLabel="Alles kiezen">
        <CheckboxGroup.Option value="1">{title}</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* a rich label, as pakske's wish rows have, in one fragment */}
      <CheckboxGroup legend="Wishes">
        <CheckboxGroup.Option value="1">
          <>
            <img src="/socks.jpg" alt="" />
            <span>{title}</span>
          </>
        </CheckboxGroup.Option>
      </CheckboxGroup>

      {/* named by a heading outside the group */}
      <CheckboxGroup aria-labelledby="toppings-heading" aria-describedby="toppings-note">
        <CheckboxGroup.Option value="ham" aria-describedby="ham-note">
          Ham
        </CheckboxGroup.Option>
      </CheckboxGroup>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the legend is required: it names the group */}
      <CheckboxGroup>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* @ts-expect-error the legend can't be empty */}
      <CheckboxGroup legend="">
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* @ts-expect-error max needs a hint that says it up front */}
      <CheckboxGroup legend="Toppings" max={2}>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* @ts-expect-error select-all would tick more boxes than max allows */}
      <CheckboxGroup legend="Toppings" max={2} hint="Choose up to 2." selectAll>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      <CheckboxGroup legend="Toppings">
        {/* @ts-expect-error an option needs a value */}
        <CheckboxGroup.Option>Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      <CheckboxGroup legend="Toppings">
        {/* @ts-expect-error an option needs a label */}
        <CheckboxGroup.Option value="ham" />
      </CheckboxGroup>

      <CheckboxGroup legend="Toppings">
        {/* @ts-expect-error an empty label says nothing */}
        <CheckboxGroup.Option value="ham" children="" />
        {/* @ts-expect-error a placeholder is no label */}
        <CheckboxGroup.Option value="ham" children="image" />
      </CheckboxGroup>

      {/* @ts-expect-error a legend and aria-labelledby name the group twice */}
      <CheckboxGroup legend="Toppings" aria-labelledby="toppings-heading">
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* @ts-expect-error the value is a list of strings */}
      <CheckboxGroup legend="Toppings" value="ham">
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>

      {/* @ts-expect-error variant is list or cards */}
      <CheckboxGroup legend="Toppings" variant="pills">
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
      </CheckboxGroup>
    </>
  );
}
