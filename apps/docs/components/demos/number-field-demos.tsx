'use client';

import { Field, NumberField } from '@artui/registry';
import { type FormEvent, useState } from 'react';

export function NumberFieldUsageDemo() {
  return (
    <Field label="Quantity" hint="Up to 10 per order.">
      {(control) => (
        <NumberField {...control} name="quantity" min={1} max={10} defaultValue={1} stepButtons />
      )}
    </Field>
  );
}

export function NumberFieldUnitDemo() {
  return (
    <Field label="Price">
      {(control) => (
        <NumberField {...control} name="price" min={0} step={0.01} unit="€" defaultValue={1234.5} />
      )}
    </Field>
  );
}

export function NumberFieldControlledDemo() {
  const [weight, setWeight] = useState<number | null>(2.5);

  return (
    <div className="grid gap-2 justify-items-start">
      <Field label="Weight">
        {(control) => (
          <NumberField
            {...control}
            unit="kg"
            min={0}
            max={30}
            step={0.5}
            value={weight}
            onValueChange={setWeight}
            stepButtons
          />
        )}
      </Field>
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
      <Field label="Amount" hint="From 10 to 5,000, in steps of 10.">
        {(control) => (
          <NumberField {...control} name="amount" min={10} max={5000} step={10} unit="€" required />
        )}
      </Field>
      <button type="submit" className="rounded-md border border-fd-border px-3 py-1.5 text-sm">
        Transfer
      </button>
      <p role="status" className="m-0 font-mono text-sm">
        {submitted}
      </p>
    </form>
  );
}

export function NumberFieldTranslatedDemo() {
  return (
    <Field label="Aantal personen" errorLabel="Fout:">
      {(control) => (
        <NumberField
          {...control}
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
      )}
    </Field>
  );
}
