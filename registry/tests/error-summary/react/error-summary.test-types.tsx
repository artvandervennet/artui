/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { ErrorSummary } from '../../../components/error-summary/react/error-summary';

import type { ReactNode } from 'react';
import type { ErrorSummaryError } from '../../../components/error-summary/react/error-summary';

const serverErrors: ErrorSummaryError[] = [{ href: '#email', message: 'Enter your email address' }];

export function ValidUses(): ReactNode {
  return (
    <>
      <ErrorSummary heading="There is a problem" />
      <ErrorSummary heading="Er is een probleem" headingLevel={1} for="signup" className="errors" />
      <ErrorSummary heading="There is a problem" errors={serverErrors} />
      <ErrorSummary heading="There is a problem" errors={[{ href: '#email', message: 'Enter your email address' }]} />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a heading is required */}
      <ErrorSummary />
      {/* @ts-expect-error an empty heading says nothing */}
      <ErrorSummary heading="" />
      {/* @ts-expect-error there is no h7 */}
      <ErrorSummary heading="There is a problem" headingLevel={7} />
      {/* @ts-expect-error a link goes to an id on this page: # first */}
      <ErrorSummary heading="There is a problem" errors={[{ href: 'email', message: 'Enter your email address' }]} />
    </>
  );
}
