'use client';

import { OptionGroup } from '@artui/registry';

export function OptionGroupUsageDemo() {
  return (
    <OptionGroup legend="Delivery" defaultValue="standard">
      <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
      <OptionGroup.Option value="express">Express</OptionGroup.Option>
      <OptionGroup.Option value="pickup">Pick up in a shop</OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupMultipleDemo() {
  return (
    <form className="flex flex-col gap-3 items-start">
      <OptionGroup legend="Toppings" multiple name="toppings" hint="Choose one or more." required>
        <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
        <OptionGroup.Option value="olives">Olives</OptionGroup.Option>
      </OptionGroup>
      <button type="submit">Order</button>
    </form>
  );
}

export function OptionGroupLimitDemo() {
  return (
    <OptionGroup
      legend="Toppings"
      multiple
      name="toppings"
      hint="Choose up to 2."
      max={2}
      defaultValue={['cheese']}
    >
      <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
      <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      <OptionGroup.Option value="olives">Olives</OptionGroup.Option>
      <OptionGroup.Option value="pineapple">Pineapple</OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupSelectAllDemo() {
  return (
    <OptionGroup
      legend="Wishes to take over"
      multiple
      name="wishes"
      selectAll
      defaultValue={['socks']}
    >
      <OptionGroup.Option value="socks">Wool socks</OptionGroup.Option>
      <OptionGroup.Option value="teapot">Teapot</OptionGroup.Option>
      <OptionGroup.Option value="book">Cookbook</OptionGroup.Option>
      <OptionGroup.Option value="game" disabled description="Already on your list">
        Board game
      </OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupCardsDemo() {
  return (
    <OptionGroup legend="Share how" variant="cards" defaultValue="copy">
      <OptionGroup.Option value="copy" description="They get their own copy and can change it.">
        Copy the list
      </OptionGroup.Option>
      <OptionGroup.Option value="linked" description="They see every change you make.">
        Share the list itself
      </OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupHorizontalDemo() {
  return (
    <OptionGroup legend="Days" multiple name="days" orientation="horizontal">
      <OptionGroup.Option value="mon">Monday</OptionGroup.Option>
      <OptionGroup.Option value="tue">Tuesday</OptionGroup.Option>
      <OptionGroup.Option value="wed">Wednesday</OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupRequiredDemo() {
  return (
    <form className="flex flex-col items-start gap-3">
      <OptionGroup
        legend="Delivery"
        name="delivery"
        required
        requiredMessage="Choose how we deliver your order."
      >
        <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
        <OptionGroup.Option value="express">Express</OptionGroup.Option>
      </OptionGroup>
      <button type="submit">Send</button>
    </form>
  );
}

export function OptionGroupErrorDemo() {
  return (
    <OptionGroup
      legend="Delivery"
      defaultValue="express"
      error="Express is sold out today. Choose another option."
    >
      <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
      <OptionGroup.Option value="express">Express</OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupTranslatedDemo() {
  return (
    <OptionGroup
      legend="Beleg"
      multiple
      name="beleg"
      hint="Kies er minstens twee."
      min={2}
      minMessage="Kies er minstens {min}."
      selectAll
      selectAllLabel="Alles kiezen"
    >
      <OptionGroup.Option value="kaas">Kaas</OptionGroup.Option>
      <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
      <OptionGroup.Option value="olijven">Olijven</OptionGroup.Option>
    </OptionGroup>
  );
}
