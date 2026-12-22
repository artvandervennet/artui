import { type FormEvent, useState } from 'react';

import { Field } from '@/components/ui/react/field';
import { NumberField } from '@/components/ui/react/number-field';

export function TransferForm() {
  const [submitted, setSubmitted] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitted(`amount=${String(data.get('amount'))}`);
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Amount" hint="From 10 to 5,000, in steps of 10.">
        {(control) => (
          <NumberField {...control} name="amount" min={10} max={5000} step={10} unit="€" required />
        )}
      </Field>
      <button type="submit">Transfer</button>
      <p role="status">{submitted}</p>
    </form>
  );
}
