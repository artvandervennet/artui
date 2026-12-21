'use client';

import { NumberField } from '@artui/registry';
import { type CSSProperties, type FormEvent, useState } from 'react';

export function NumberFieldUsageDemo() {
  return (
    <NumberField
      label="Quantity"
      hint="Up to 10 per order."
      name="quantity"
      min={1}
      max={10}
      defaultValue={1}
      stepButtons
    />
  );
}

export function NumberFieldUnitDemo() {
  return (
    <div className="grid gap-4 justify-items-start">
      <NumberField label="Price" name="price" min={0} step={0.01} unit="€" defaultValue={1234.5} />
      <NumberField label="Discount" name="discount" min={0} max={100} unit="%" defaultValue={15} />
    </div>
  );
}

export function NumberFieldControlledDemo() {
  const [weight, setWeight] = useState<number | null>(2.5);

  return (
    <div className="grid gap-2 justify-items-start">
      <NumberField
        label="Weight"
        unit="kg"
        min={0}
        max={30}
        step={0.5}
        value={weight}
        onValueChange={setWeight}
        stepButtons
      />
      <p className="m-0 text-sm opacity-75">The app holds: {String(weight)}</p>
      <button
        type="button"
        className="rounded-md border border-fd-border px-3 py-1.5 text-sm"
        onClick={() => setWeight(null)}
      >
        Clear
      </button>
    </div>
  );
}

export function NumberFieldFormDemo() {
  const [submitted, setSubmitted] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitted(`amount=${String(data.get('amount'))}`);
  }

  return (
    <form className="grid gap-3 justify-items-start" onSubmit={handleSubmit}>
      <NumberField
        label="Amount"
        hint="From 10 to 5,000, in steps of 10."
        name="amount"
        min={10}
        max={5000}
        step={10}
        unit="€"
        required
      />
      <button type="submit" className="rounded-md border border-fd-border px-3 py-1.5 text-sm">
        Transfer
      </button>
      <p role="status" className="m-0 font-mono text-sm">
        {submitted}
      </p>
    </form>
  );
}

// The mark before an error is read as "Fout:"; the token is inherited, so a
// wrapper can set it for one part of the page.
const DUTCH_ERROR_LABEL = { '--artui-number-field-error-label': '"Fout:"' } as CSSProperties;

export function NumberFieldTranslatedDemo() {
  return (
    <div style={DUTCH_ERROR_LABEL}>
      <NumberField
        label="Aantal personen"
        locale="nl-BE"
        min={1}
        max={12}
        defaultValue={2}
        stepButtons={{ decrease: 'Minder', increase: 'Meer' }}
        messages={{
          valueMissing: 'Vul een aantal in.',
          badInput: 'Vul een getal in, zoals {example}.',
          rangeUnderflow: 'Vul {min} of meer in.',
          rangeOverflow: 'Vul {max} of minder in.',
          stepMismatch: 'Vul {lower} of {upper} in.',
        }}
      />
    </div>
  );
}
