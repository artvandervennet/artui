import { type FormEvent, useState } from 'react';

import { ErrorSummary } from '@/components/ui/react/error-summary';
import { Field } from '@/components/ui/react/field';
import { OptionGroup } from '@/components/ui/react/option-group';

export function DetailsForm() {
  const [isSent, setIsSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSent(true);
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorSummary heading="There is a problem" />
      <Field label="Full name" validate messages={{ valueMissing: 'Enter your full name' }}>
        <input name="name" autoComplete="name" required />
      </Field>
      <OptionGroup legend="Contact preference" required>
        <OptionGroup.Option value="email">Email</OptionGroup.Option>
        <OptionGroup.Option value="phone">Phone</OptionGroup.Option>
      </OptionGroup>
      <button type="submit">Continue</button>
      <p role="status">{isSent ? 'Sent.' : ''}</p>
    </form>
  );
}
