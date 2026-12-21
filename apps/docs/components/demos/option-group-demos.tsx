'use client';

import { OptionGroup } from '@artui/registry';
import { useState } from 'react';

const SUBMIT_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

export function OptionGroupUsageDemo() {
  const [delivery, setDelivery] = useState('standard');
  return (
    <div className="flex flex-col gap-3">
      <OptionGroup legend="Delivery" value={delivery} onValueChange={setDelivery}>
        <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
        <OptionGroup.Option value="express">Express</OptionGroup.Option>
        <OptionGroup.Option value="pickup">Pick up in a shop</OptionGroup.Option>
      </OptionGroup>
      <p className="m-0 text-sm" aria-live="polite">
        Chosen: {delivery}
      </p>
    </div>
  );
}

export function OptionGroupMultipleDemo() {
  const [sent, setSent] = useState<string[] | null>(null);
  return (
    <form
      className="flex flex-col gap-3 items-start"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll('toppings').map(String));
      }}
    >
      <OptionGroup legend="Toppings" multiple name="toppings" hint="Choose one or more." required>
        <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
        <OptionGroup.Option value="ham" description="From the farm down the road">
          Ham
        </OptionGroup.Option>
        <OptionGroup.Option value="olives">Olives</OptionGroup.Option>
      </OptionGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Order
      </button>
      <p role="status" className="m-0 text-sm">
        {sent ? `Sent: ${sent.join(', ')}` : ''}
      </p>
    </form>
  );
}

export function OptionGroupLimitDemo() {
  const [toppings, setToppings] = useState<string[]>(['cheese']);
  return (
    <div className="flex flex-col gap-3 items-start">
      <OptionGroup
        legend="Toppings"
        multiple
        name="toppings"
        hint="Choose up to 2."
        max={2}
        value={toppings}
        onValueChange={setToppings}
      >
        <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
        <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
        <OptionGroup.Option value="olives">Olives</OptionGroup.Option>
        <OptionGroup.Option value="pineapple">Pineapple</OptionGroup.Option>
      </OptionGroup>
      <p className="m-0 text-sm">Chosen: {toppings.join(', ') || 'none'}</p>
    </div>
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
      <OptionGroup.Option value="thu">Thursday</OptionGroup.Option>
      <OptionGroup.Option value="fri">Friday</OptionGroup.Option>
    </OptionGroup>
  );
}

export function OptionGroupRequiredDemo() {
  const [isSent, setIsSent] = useState(false);
  return (
    <form
      className="flex flex-col items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setIsSent(true);
      }}
    >
      <OptionGroup
        legend="Delivery"
        hint="Press Send without choosing to see the error."
        required
        requiredMessage="Choose how we deliver your order."
      >
        <OptionGroup.Option value="standard" description="3 to 5 working days">
          Standard
        </OptionGroup.Option>
        <OptionGroup.Option value="express" description="Tomorrow, ordered before 18:00">
          Express
        </OptionGroup.Option>
      </OptionGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Send
      </button>
      <p className="m-0 text-sm" role="status">
        {isSent ? 'Sent.' : ''}
      </p>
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
    <form className="flex flex-col gap-3 items-start" onSubmit={(event) => event.preventDefault()}>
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
      <button type="submit" className={SUBMIT_CLASS}>
        Bestellen
      </button>
    </form>
  );
}
