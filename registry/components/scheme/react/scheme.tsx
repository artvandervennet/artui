import { createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { DEFAULT_SCHEME_NAMES } from '../scheme-element';
import { SCHEMES } from '../scheme-script';

import '../scheme-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { SchemeChangeDetail } from '../scheme-element';
import type { SchemeValue } from '../scheme-script';

/** A sentence for the button's name; `{scheme}` is required, `{next}` optional. */
export type SchemeButtonLabel = `${string}{scheme}${string}`;

type SchemeNameProps<A extends string, L extends string, D extends string> = {
  /** Name of the system scheme. Default "System". */
  autoLabel?: AccessibleText<A>;
  /** Default "Light". */
  lightLabel?: AccessibleText<L>;
  /** Default "Dark". */
  darkLabel?: AccessibleText<D>;
};

type SchemeSharedProps = {
  /** Save the choice in localStorage and follow choices made in other tabs. */
  remember?: boolean;
  /** localStorage key. Default "artui-scheme". */
  storageKey?: string;
  /** Attribute on <html> that holds the scheme. Default "data-scheme". */
  attribute?: string;
  /** Runs whenever the page's scheme changes, from this switch or any other. */
  onSchemeChange?: (scheme: SchemeValue) => void;
  /** Class on the <artui-scheme> host. */
  className?: string;
};

export type SchemeProps<A extends string, L extends string, D extends string> = SchemeSharedProps &
  SchemeNameProps<A, L, D> & {
    /** The button's name. Default "Colour scheme: {scheme}. Switch to {next}." */
    buttonLabel?: SchemeButtonLabel;
    /** The button draws its own content: a circle and the current scheme's name. */
    children?: never;
  };

export type SchemeChoiceProps<G extends string, A extends string, L extends string, D extends string> =
  SchemeSharedProps &
    SchemeNameProps<A, L, D> & {
      /** The visible name of the radio group. */
      legend: AccessibleText<G>;
      children?: never;
    };

type NameFields = { autoLabel?: string; lightLabel?: string; darkLabel?: string };

/**
 * React layer for `<artui-scheme>`: one button that moves the page from the
 * system's colour scheme to light, to dark and back. `Scheme.Choice` is the
 * same switch as three radios in a fieldset.
 *
 *   <Scheme remember />
 *   <Scheme.Choice legend="Colour scheme" remember />
 *
 * The markup is the same on the server and in every browser: the element
 * writes the button's name, the checked radio and the host's `data-scheme`
 * once it runs, so a remembered scheme never causes a hydration mismatch.
 * Put `SCHEME_SCRIPT` from `scheme-script.ts` in <head> so the page itself
 * paints in that scheme.
 */
function SchemeButton<const A extends string, const L extends string, const D extends string>(
  props: SchemeProps<A, L, D>,
): ReactElement {
  const { buttonLabel, ...shared } = props;
  const names = getNames(props);

  return (
    <SchemeHost {...shared} buttonLabel={buttonLabel}>
      {/* The element sets aria-label once it runs, which may be before React hydrates. */}
      <button type="button" className="artui-scheme-button" suppressHydrationWarning>
        <span className="artui-scheme-indicator" aria-hidden="true" />
        {SCHEMES.map((scheme) => (
          <span key={scheme} className="artui-scheme-name" data-artui-when={scheme}>
            {names[scheme]}
          </span>
        ))}
      </button>
    </SchemeHost>
  );
}

function SchemeChoice<
  const G extends string,
  const A extends string,
  const L extends string,
  const D extends string,
>(props: SchemeChoiceProps<G, A, L, D>): ReactElement {
  const { legend, ...shared } = props;
  const names = getNames(props);
  const name = `${useId()}scheme`;

  return (
    <SchemeHost {...shared}>
      <fieldset className="artui-scheme-choice">
        <legend className="artui-scheme-legend">{legend}</legend>
        {SCHEMES.map((scheme) => (
          <label key={scheme} className="artui-scheme-option">
            <input type="radio" name={name} value={scheme} />
            {names[scheme]}
          </label>
        ))}
      </fieldset>
    </SchemeHost>
  );
}

export const Scheme = Object.assign(SchemeButton, { Choice: SchemeChoice });

type SchemeHostProps = SchemeSharedProps & NameFields & { buttonLabel?: string; children: ReactNode };

function SchemeHost(props: SchemeHostProps): ReactElement {
  const { remember, storageKey, attribute, onSchemeChange, className, buttonLabel, children } = props;
  const hostRef = useRef<HTMLElement>(null);

  useElementEvent<CustomEvent<SchemeChangeDetail>>(
    hostRef,
    'artui-scheme-change',
    onSchemeChange && ((event) => onSchemeChange(event.detail.scheme)),
  );

  // The host's data-scheme is the element's too, hence suppressHydrationWarning.
  return createElement(
    'artui-scheme',
    {
      ref: hostRef,
      className,
      suppressHydrationWarning: true,
      remember: remember ? '' : undefined,
      'storage-key': storageKey,
      attribute,
      'button-label': buttonLabel,
      'auto-label': props.autoLabel,
      'light-label': props.lightLabel,
      'dark-label': props.darkLabel,
    },
    children,
  );
}

function getNames(fields: NameFields): Record<SchemeValue, string> {
  return {
    auto: fields.autoLabel ?? DEFAULT_SCHEME_NAMES.auto,
    light: fields.lightLabel ?? DEFAULT_SCHEME_NAMES.light,
    dark: fields.darkLabel ?? DEFAULT_SCHEME_NAMES.dark,
  };
}
