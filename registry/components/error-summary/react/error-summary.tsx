import { createElement } from 'react';

import '../error-summary-element';

import type { ReactElement } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';

export type ErrorSummaryHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** One error from a server check: `#` and the id of the field's control, and the message shown next to it. */
export interface ErrorSummaryError {
  href: `#${string}`;
  message: string;
}

export interface ErrorSummaryProps<T extends string = string> {
  /** What happened, such as "There is a problem". Required, and not "" or a placeholder word. */
  heading: AccessibleText<T>;
  /** The heading's level. Default 2. */
  headingLevel?: ErrorSummaryHeadingLevel;
  /** Id of the form whose errors it lists, when it is not inside that form. */
  for?: string;
  /** Errors your server found. Without them the summary lists the form's errors after a failed submit. */
  errors?: readonly ErrorSummaryError[];
  /** Class on the host. */
  className?: string;
}

/**
 * React layer for `<artui-error-summary>`. It renders the heading and the
 * list, with a link per error passed in, so the server HTML holds them, and
 * makes a missing or placeholder heading a compile error. Render it at the
 * top of the form; after a failed submit the element fills the list itself.
 *
 *   <ErrorSummary heading="There is a problem" errors={serverErrors} />
 */
export function ErrorSummary<const T extends string>({
  heading,
  headingLevel = 2,
  for: formId,
  errors = [],
  className,
}: ErrorSummaryProps<T>): ReactElement {
  return createElement(
    'artui-error-summary',
    { for: formId, className },
    createElement(`h${headingLevel}`, null, heading),
    <ul>
      {errors.map((error, index) => (
        <li key={`${index}${error.href}`}>
          <a href={error.href}>{error.message}</a>
        </li>
      ))}
    </ul>,
  );
}
