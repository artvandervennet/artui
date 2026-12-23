'use client';

import { ErrorSummary, Field, OptionGroup } from '@artui/registry';

export function ErrorSummaryUsageDemo() {
  return (
    <form className="grid w-full max-w-sm gap-4 justify-items-start">
      <ErrorSummary className="justify-self-stretch" heading="There is a problem" />
      <Field
        className="justify-self-stretch"
        label="Full name"
        validate
        messages={{ valueMissing: 'Enter your full name' }}
      >
        <input name="name" autoComplete="name" required />
      </Field>
      <OptionGroup legend="Contact preference" required>
        <OptionGroup.Option value="email">Email</OptionGroup.Option>
        <OptionGroup.Option value="phone">Phone</OptionGroup.Option>
      </OptionGroup>
      <button type="submit">Continue</button>
    </form>
  );
}

export function ErrorSummaryServerDemo() {
  return (
    <form className="grid w-full max-w-sm gap-4 justify-items-start">
      <ErrorSummary
        className="justify-self-stretch"
        heading="There is a problem"
        errors={[{ href: '#email', message: 'This email address already has an account' }]}
      />
      <Field
        className="justify-self-stretch"
        label="Email address"
        id="email"
        error="This email address already has an account"
      >
        <input type="email" name="email" autoComplete="email" defaultValue="ada@example.com" />
      </Field>
      <button type="submit">Create account</button>
    </form>
  );
}
