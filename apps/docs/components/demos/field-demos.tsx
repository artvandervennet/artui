'use client';

import { Field, Password } from '@artui/registry';
import type { FormEvent } from 'react';
import { useState } from 'react';

export function FieldUsageDemo() {
  return (
    <form onSubmit={(event) => event.preventDefault()} className="grid gap-4 justify-items-start">
      <Field
        label="Email"
        hint="We only use it to send the receipt."
        validate
        messages={{
          valueMissing: 'Enter your email address.',
          typeMismatch: 'Enter an email address like name@example.com.',
        }}
      >
        <input type="email" name="email" autoComplete="email" required />
      </Field>
      <button type="submit">Send</button>
    </form>
  );
}

export function FieldServerErrorDemo() {
  const [error, setError] = useState<string>();

  // The demo's stand-in for a request: the server always says the address is taken.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('This address already has an account. Sign in instead, or use another address.');
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('#server-error-email')?.focus(),
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 justify-items-start">
      <Field label="Email" id="server-error-email" error={error}>
        <input type="email" name="email" autoComplete="email" onInput={() => setError(undefined)} />
      </Field>
      <button type="submit">Create account</button>
    </form>
  );
}

export function FieldPasswordDemo() {
  return (
    <Field
      label="New password"
      hint="At least 12 characters."
      validate
      messages={{ tooShort: 'Use at least 12 characters.' }}
    >
      {(control) => (
        <Password
          {...control}
          autoComplete="new-password"
          name="new-password"
          minLength={12}
          required
        />
      )}
    </Field>
  );
}

export function FieldCounterDemo() {
  return (
    <Field label="Bio" hint="Shown on your profile." counter marker="optional">
      <textarea name="bio" rows={3} maxLength={160} />
    </Field>
  );
}

export function FieldTranslatedDemo() {
  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="grid gap-4 justify-items-start"
    >
      <Field
        label="Telefoon"
        marker="optional"
        optionalText="(optioneel)"
        errorLabel="Fout:"
        validate
        messages={{ patternMismatch: 'Schrijf alleen cijfers, spaties en een + vooraan.' }}
      >
        <input type="tel" name="phone" autoComplete="tel" pattern="\+?[0-9 ]+" />
      </Field>
      <button type="submit">Opslaan</button>
    </form>
  );
}

export function FieldDisabledDemo() {
  return (
    <Field label="Account number" hint="Set when the account was opened.">
      <input name="account" defaultValue="BE68 5390 0754 7034" disabled />
    </Field>
  );
}
