'use client';

import { RadioGroup } from '@artui/registry';
import { useState } from 'react';

const SUBMIT_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

export function RadioGroupUsageDemo() {
  const [delivery, setDelivery] = useState('standard');
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup legend="Delivery" value={delivery} onValueChange={setDelivery}>
        <RadioGroup.Option value="standard">Standard</RadioGroup.Option>
        <RadioGroup.Option value="express">Express</RadioGroup.Option>
        <RadioGroup.Option value="pickup">Pick up in a shop</RadioGroup.Option>
      </RadioGroup>
      <p className="m-0 text-sm" aria-live="polite">
        Chosen: {delivery}
      </p>
    </div>
  );
}

export function RadioGroupCardsDemo() {
  return (
    <RadioGroup legend="Share how" variant="cards" defaultValue="copy">
      <RadioGroup.Option value="copy" description="They get their own copy and can change it.">
        Copy the list
      </RadioGroup.Option>
      <RadioGroup.Option value="linked" description="They see every change you make.">
        Share the list itself
      </RadioGroup.Option>
    </RadioGroup>
  );
}

export function RadioGroupHorizontalDemo() {
  return (
    <RadioGroup legend="Size" variant="cards" orientation="horizontal" defaultValue="m">
      <RadioGroup.Option value="s">Small</RadioGroup.Option>
      <RadioGroup.Option value="m">Medium</RadioGroup.Option>
      <RadioGroup.Option value="l">Large</RadioGroup.Option>
    </RadioGroup>
  );
}

export function RadioGroupRequiredDemo() {
  const [isSent, setIsSent] = useState(false);
  return (
    <form
      className="flex flex-col items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setIsSent(true);
      }}
    >
      <RadioGroup
        legend="Delivery"
        hint="Press Send without choosing to see the error."
        required
        requiredMessage="Choose how we deliver your order."
      >
        <RadioGroup.Option value="standard" description="3 to 5 working days">
          Standard
        </RadioGroup.Option>
        <RadioGroup.Option value="express" description="Tomorrow, ordered before 18:00">
          Express
        </RadioGroup.Option>
      </RadioGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Send
      </button>
      <p className="m-0 text-sm" role="status">
        {isSent ? 'Sent.' : ''}
      </p>
    </form>
  );
}

export function RadioGroupServerErrorDemo() {
  return (
    <RadioGroup
      legend="Delivery"
      defaultValue="express"
      error="Express is sold out today. Choose another option."
    >
      <RadioGroup.Option value="standard">Standard</RadioGroup.Option>
      <RadioGroup.Option value="express">Express</RadioGroup.Option>
    </RadioGroup>
  );
}
