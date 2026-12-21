'use client';

import { CheckboxGroup } from '@artui/registry';
import { useState } from 'react';

const SUBMIT_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

export function CheckboxGroupUsageDemo() {
  const [sent, setSent] = useState<string[] | null>(null);
  return (
    <form
      className="flex flex-col gap-3 items-start"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll('toppings').map(String));
      }}
    >
      <CheckboxGroup legend="Toppings" name="toppings" hint="Choose one or more." required>
        <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
        <CheckboxGroup.Option value="ham" description="From the farm down the road">
          Ham
        </CheckboxGroup.Option>
        <CheckboxGroup.Option value="olives">Olives</CheckboxGroup.Option>
      </CheckboxGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Order
      </button>
      <p role="status" className="m-0 text-sm">
        {sent ? `Sent: ${sent.join(', ')}` : ''}
      </p>
    </form>
  );
}

export function CheckboxGroupLimitDemo() {
  const [toppings, setToppings] = useState<string[]>(['cheese']);
  return (
    <div className="flex flex-col gap-3 items-start">
      <CheckboxGroup
        legend="Toppings"
        name="toppings"
        hint="Choose up to 2."
        max={2}
        value={toppings}
        onValueChange={setToppings}
      >
        <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
        <CheckboxGroup.Option value="olives">Olives</CheckboxGroup.Option>
        <CheckboxGroup.Option value="pineapple">Pineapple</CheckboxGroup.Option>
      </CheckboxGroup>
      <p className="m-0 text-sm">Chosen: {toppings.join(', ') || 'none'}</p>
    </div>
  );
}

export function CheckboxGroupSelectAllDemo() {
  return (
    <CheckboxGroup legend="Wishes to take over" name="wishes" selectAll defaultValue={['socks']}>
      <CheckboxGroup.Option value="socks">Wool socks</CheckboxGroup.Option>
      <CheckboxGroup.Option value="teapot">Teapot</CheckboxGroup.Option>
      <CheckboxGroup.Option value="book">Cookbook</CheckboxGroup.Option>
      <CheckboxGroup.Option value="game" disabled description="Already on your list">
        Board game
      </CheckboxGroup.Option>
    </CheckboxGroup>
  );
}

export function CheckboxGroupCardsDemo() {
  return (
    <CheckboxGroup
      legend="Notifications"
      name="notify"
      variant="cards"
      orientation="horizontal"
      defaultValue={['email']}
    >
      <CheckboxGroup.Option value="email" description="A summary once a day">
        Email
      </CheckboxGroup.Option>
      <CheckboxGroup.Option value="push" description="Right away, on this device">
        Push
      </CheckboxGroup.Option>
      <CheckboxGroup.Option value="sms" description="Only for deliveries">
        Text message
      </CheckboxGroup.Option>
    </CheckboxGroup>
  );
}

export function CheckboxGroupHorizontalDemo() {
  return (
    <CheckboxGroup legend="Days" name="days" orientation="horizontal">
      <CheckboxGroup.Option value="mon">Monday</CheckboxGroup.Option>
      <CheckboxGroup.Option value="tue">Tuesday</CheckboxGroup.Option>
      <CheckboxGroup.Option value="wed">Wednesday</CheckboxGroup.Option>
      <CheckboxGroup.Option value="thu">Thursday</CheckboxGroup.Option>
      <CheckboxGroup.Option value="fri">Friday</CheckboxGroup.Option>
    </CheckboxGroup>
  );
}

export function CheckboxGroupErrorDemo() {
  return (
    <CheckboxGroup
      legend="Toppings"
      name="toppings"
      error="We ran out of olives. Choose something else."
    >
      <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
      <CheckboxGroup.Option value="olives">Olives</CheckboxGroup.Option>
    </CheckboxGroup>
  );
}

export function CheckboxGroupTranslatedDemo() {
  return (
    <form className="flex flex-col gap-3 items-start" onSubmit={(event) => event.preventDefault()}>
      <CheckboxGroup
        legend="Beleg"
        name="beleg"
        hint="Kies er minstens twee."
        min={2}
        minMessage="Kies er minstens {min}."
        selectAll
        selectAllLabel="Alles kiezen"
      >
        <CheckboxGroup.Option value="kaas">Kaas</CheckboxGroup.Option>
        <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
        <CheckboxGroup.Option value="olijven">Olijven</CheckboxGroup.Option>
      </CheckboxGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Bestellen
      </button>
    </form>
  );
}
