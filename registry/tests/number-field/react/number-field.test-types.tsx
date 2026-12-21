/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { NumberField } from '../../../components/number-field/react/number-field';

import type { ReactNode } from 'react';

const noop = (): void => {};
declare const count: number;
declare const stored: number | null;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <NumberField label="Quantity" />
      <NumberField aria-label="Weight" />
      <NumberField aria-labelledby="guests-heading" />

      {/* uncontrolled, controlled */}
      <NumberField label="Quantity" defaultValue={1} />
      <NumberField label="Quantity" defaultValue={null} />
      <NumberField label="Quantity" value={stored} onValueChange={noop} />
      <NumberField label="Quantity" onValueChange={noop} />

      {/* min, max and step as literals and as numbers */}
      <NumberField label="Quantity" min={1} max={10} step={1} defaultValue={5} />
      <NumberField label="Price" min={0} max={99.99} step={0.01} largeStep={1} />
      <NumberField label="Temperature" min={-40} max={-10} defaultValue={-20} />
      <NumberField label="Ratio" min={0.25} max={0.5} />
      <NumberField label="Quantity" min={count} max={count} step={count} defaultValue={count} />
      <NumberField label="Quantity" min={5} max={5} defaultValue={5} />

      {/* the rest */}
      <NumberField
        ref={createRef<HTMLInputElement>()}
        id="qty"
        label="Quantity"
        name="quantity"
        required
        disabled
        readOnly
        unit="kg"
        hint="Up to 10 per order."
        error="Only 3 left."
        locale="nl-BE"
        stepButtons={{ decrease: 'Minder', increase: 'Meer' }}
        messages={{ rangeOverflow: 'Hoogstens {max}.' }}
        className="narrow"
        aria-describedby="note"
      />
      <NumberField label="Quantity" stepButtons />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a number field needs a name */}
      <NumberField />

      {/* @ts-expect-error label and aria-label together */}
      <NumberField label="Quantity" aria-label="Quantity" />

      {/* @ts-expect-error min above max */}
      <NumberField label="Quantity" min={10} max={1} />

      {/* @ts-expect-error min above max, in decimals */}
      <NumberField label="Price" min={0.5} max={0.25} />

      {/* @ts-expect-error a step of 0 */}
      <NumberField label="Quantity" step={0} />

      {/* @ts-expect-error a negative step */}
      <NumberField label="Quantity" step={-1} />

      {/* @ts-expect-error a starting value above max */}
      <NumberField label="Quantity" max={10} defaultValue={12} />

      {/* @ts-expect-error a controlled value below min */}
      <NumberField label="Quantity" min={1} value={0} onValueChange={noop} />

      {/* @ts-expect-error value without onValueChange */}
      <NumberField label="Quantity" value={1} />

      {/* @ts-expect-error value and defaultValue together */}
      <NumberField label="Quantity" value={1} defaultValue={1} onValueChange={noop} />

      {/* @ts-expect-error the input is a text input the element makes a spinbutton */}
      <NumberField label="Quantity" type="number" />

      {/* @ts-expect-error the element owns aria-valuenow */}
      <NumberField label="Quantity" aria-valuenow={1} />

      {/* @ts-expect-error onChange is replaced by onValueChange */}
      <NumberField label="Quantity" onChange={noop} />

      {/* @ts-expect-error step buttons need both words */}
      <NumberField label="Aantal" stepButtons={{ decrease: 'Minder' }} />
    </>
  );
}
