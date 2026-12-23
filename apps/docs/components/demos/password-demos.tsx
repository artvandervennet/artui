'use client';

import { Password } from '@artui/registry';

export function PasswordUsageDemo() {
  return (
    <form onSubmit={(event) => event.preventDefault()} className="grid gap-3 justify-items-start">
      <Password label="Password" autoComplete="current-password" name="password" required />
      <button type="submit">Sign in</button>
    </form>
  );
}

export function PasswordNewPasswordDemo() {
  return (
    <div className="grid gap-1 justify-items-start">
      <Password
        label="New password"
        autoComplete="new-password"
        name="new-password"
        minLength={12}
        aria-describedby="new-password-hint"
      />
      <p id="new-password-hint" className="m-0 text-sm opacity-75">
        At least 12 characters.
      </p>
    </div>
  );
}

export function PasswordTranslatedDemo() {
  return (
    <Password
      label="Wachtwoord"
      autoComplete="current-password"
      name="password"
      toggleLabel="Wachtwoord tonen"
      shownMessage="Wachtwoord zichtbaar"
      hiddenMessage="Wachtwoord verborgen"
    />
  );
}

export function PasswordDisabledDemo() {
  return <Password label="Password" autoComplete="current-password" disabled />;
}
