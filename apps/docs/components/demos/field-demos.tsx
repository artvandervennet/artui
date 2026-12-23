'use client';

import { Field, Password } from '@artui/registry';

export function FieldUsageDemo() {
  return (
    <form
      method="post"
      action="/order"
      onSubmit={(event) => event.preventDefault()}
      className="grid w-full max-w-xs gap-4 justify-items-start"
    >
      <Field
        className="justify-self-stretch"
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
  return (
    <Field className="w-full max-w-xs" label="Email" error="This address already has an account.">
      <input type="email" name="email" autoComplete="email" />
    </Field>
  );
}

export function FieldPasswordDemo() {
  return (
    <Field
      className="w-full max-w-xs"
      label="New password"
      hint="At least 12 characters."
      validate
      messages={{ tooShort: 'Use at least 12 characters.' }}
    >
      {(control) => (
        <Password
          {...control}
          name="new-password"
          autoComplete="new-password"
          minLength={12}
          required
        />
      )}
    </Field>
  );
}

export function FieldCounterDemo() {
  return (
    <Field
      className="w-full max-w-xs"
      label="Bio"
      hint="Shown on your profile."
      counter
      marker="optional"
    >
      <textarea name="bio" rows={3} maxLength={160} />
    </Field>
  );
}

export function FieldTranslatedDemo() {
  return (
    <Field
      className="w-full max-w-xs"
      label="Telefoon"
      marker="optional"
      optionalText="(optioneel)"
      errorLabel="Fout:"
      validate
      messages={{ patternMismatch: 'Schrijf alleen cijfers, spaties en een + vooraan.' }}
    >
      <input type="tel" name="phone" autoComplete="tel" pattern="\+?[0-9 ]+" />
    </Field>
  );
}

export function FieldDisabledDemo() {
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field label="Account number" hint="Set when the account was opened.">
        <input name="account" defaultValue="BE68 5390 0754 7034" disabled />
      </Field>
      <Field label="Customer number" hint="Quote it when you call us.">
        <input name="customer" defaultValue="C-20481" readOnly />
      </Field>
    </div>
  );
}
