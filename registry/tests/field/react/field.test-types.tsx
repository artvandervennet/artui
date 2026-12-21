/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { Field } from '../../../components/field/react/field';
import { Password } from '../../../components/password/react/password';

import type { ReactNode } from 'react';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* a plain child */}
      <Field label="Email">
        <input type="email" autoComplete="email" />
      </Field>

      {/* every prop */}
      <Field
        label="Bio"
        hint={<>Shown on <a href="/profile">your profile</a>.</>}
        error="Too long."
        validate
        messages={{ valueMissing: 'Write something about yourself.', tooShort: 'Write at least 20 characters.' }}
        marker="optional"
        requiredMark="*"
        optionalText="(optioneel)"
        errorLabel="Fout:"
        counter
        counterText="{remaining} tekens over"
        counterMessage="Nog {remaining} tekens"
        id="bio"
        className="wide"
      >
        <textarea maxLength={200} />
      </Field>

      {/* a function child, and a Password named through it */}
      <Field label="Email">{(control) => <input type="email" autoComplete="email" {...control} />}</Field>
      <Field label="Password">{(control) => <Password {...control} autoComplete="current-password" />}</Field>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a label is required */}
      <Field>
        <input type="email" autoComplete="email" />
      </Field>

      {/* @ts-expect-error an empty label says nothing */}
      <Field label="">
        <input type="email" autoComplete="email" />
      </Field>

      {/* @ts-expect-error a placeholder label says nothing */}
      <Field label="Image">
        <input type="email" autoComplete="email" />
      </Field>

      {/* @ts-expect-error marker takes required, optional or none */}
      <Field label="Email" marker="always">
        <input type="email" autoComplete="email" />
      </Field>

      {/* @ts-expect-error a message for a check that does not exist */}
      <Field label="Email" messages={{ missing: 'Enter your email.' }}>
        <input type="email" autoComplete="email" />
      </Field>

      {/* @ts-expect-error the control is required */}
      <Field label="Email" />
    </>
  );
}
