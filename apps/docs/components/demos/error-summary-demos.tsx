'use client';

import type { ErrorSummaryError } from '@artui/registry';
import { ErrorSummary, Field, OptionGroup } from '@artui/registry';
import type { FormEvent } from 'react';
import { useState } from 'react';

const SUBMIT_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

export function ErrorSummaryUsageDemo() {
  const [isSent, setIsSent] = useState(false);

  return (
    <form
      className="grid w-full max-w-sm gap-4 justify-items-start"
      onSubmit={(event) => {
        event.preventDefault();
        setIsSent(true);
      }}
    >
      <ErrorSummary className="justify-self-stretch" heading="There is a problem" />
      <Field
        className="justify-self-stretch"
        label="Full name"
        validate
        messages={{ valueMissing: 'Enter your full name' }}
      >
        <input name="name" autoComplete="name" required />
      </Field>
      <Field
        className="justify-self-stretch"
        label="Email address"
        validate
        messages={{
          valueMissing: 'Enter your email address',
          typeMismatch: 'Enter an email address like name@example.com',
        }}
      >
        <input type="email" name="email" autoComplete="email" required />
      </Field>
      <OptionGroup legend="Contact preference" required>
        <OptionGroup.Option value="email">Email</OptionGroup.Option>
        <OptionGroup.Option value="phone">Phone</OptionGroup.Option>
      </OptionGroup>
      <button type="submit" className={SUBMIT_CLASS}>
        Continue
      </button>
      <p className="m-0 text-sm" role="status">
        {isSent ? 'Sent.' : ''}
      </p>
    </form>
  );
}

const TAKEN: ErrorSummaryError = {
  href: '#server-email',
  message: 'This email address already has an account',
};

export function ErrorSummaryServerDemo() {
  const [errors, setErrors] = useState<ErrorSummaryError[]>([]);

  // The demo's stand-in for a request: the server always says the address is taken.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setTimeout(() => setErrors([TAKEN]), 400);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid w-full max-w-sm gap-4 justify-items-start"
    >
      <ErrorSummary className="justify-self-stretch" heading="There is a problem" errors={errors} />
      <Field
        className="justify-self-stretch"
        label="Email address"
        id="server-email"
        error={errors.length > 0 ? TAKEN.message : undefined}
      >
        <input type="email" name="email" autoComplete="email" defaultValue="ada@example.com" />
      </Field>
      <button type="submit" className={SUBMIT_CLASS}>
        Create account
      </button>
    </form>
  );
}
