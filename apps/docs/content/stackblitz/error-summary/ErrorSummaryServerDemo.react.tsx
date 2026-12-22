import { type FormEvent, useState } from 'react';

import { ErrorSummary, type ErrorSummaryError } from '@/components/ui/react/error-summary';
import { Field } from '@/components/ui/react/field';

const TAKEN: ErrorSummaryError = {
  href: '#email',
  message: 'This email address already has an account',
};

export function CreateAccount() {
  const [errors, setErrors] = useState<ErrorSummaryError[]>([]);

  // Stands in for a request to a server that always says the address is taken.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setTimeout(() => setErrors([TAKEN]), 400);
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <ErrorSummary heading="There is a problem" errors={errors} />
      <Field label="Email address" id="email" error={errors[0]?.message}>
        <input type="email" name="email" autoComplete="email" defaultValue="ada@example.com" />
      </Field>
      <button type="submit">Create account</button>
    </form>
  );
}
