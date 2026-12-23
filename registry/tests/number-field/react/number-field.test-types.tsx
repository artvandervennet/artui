/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Field } from '../../../components/field/react/field';
import { NumberField } from '../../../components/number-field/react/number-field';

import type { ReactNode } from 'react';

const noop = (): void => {};
declare const count: number;
declare const stored: number | null;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* inside a Field, named through its control */}
      <Field label="Quantity" hint="Up to 10 per order." error="Only 3 left.">
        {(control) => <NumberField {...control} name="quantity" />}
      </Field>
      <NumberField aria-labelledby="guests-heading" />

      {/* uncontrolled, controlled */}
      <NumberField aria-labelledby="qty" defaultValue={1} />
      <NumberField aria-labelledby="qty" defaultValue={null} />
      <NumberField aria-labelledby="qty" value={stored} onValueChange={noop} />
      <NumberField aria-labelledby="qty" onValueChange={noop} />

      {/* min, max and step as literals and as numbers */}
      <NumberField aria-labelledby="qty" min={1} max={10} step={1} defaultValue={5} />
      <NumberField aria-labelledby="price" min={0} max={99.99} step={0.01} largeStep={1} />
      <NumberField aria-labelledby="temperature" min={-40} max={-10} defaultValue={-20} />
      <NumberField aria-labelledby="ratio" min={0.25} max={0.5} />
      <NumberField aria-labelledby="qty" min={count} max={count} step={count} defaultValue={count} />
      <NumberField aria-labelledby="qty" min={5} max={5} defaultValue={5} />

      {/* the rest */}
      <NumberField
        ref={createRef<HTMLInputElement>()}
        id="qty"
        aria-labelledby="qty-label"
        aria-describedby="qty-hint"
        aria-invalid="false"
        name="quantity"
        required
        disabled
        readOnly
        unit="kg"
        locale="nl-BE"
        stepButtons={{ decrease: 'Minder', increase: 'Meer' }}
        messages={{ rangeOverflow: 'Hoogstens {max}.', valueMissing: 'Vul een aantal in.' }}
        className="narrow"
      />
      <NumberField aria-labelledby="qty" stepButtons />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a number field needs the Field's label id */}
      <NumberField />

      {/* @ts-expect-error the label belongs on the Field */}
      <NumberField label="Quantity" />

      {/* @ts-expect-error the label belongs on the Field, also next to its control */}
      <Field label="Quantity">{(control) => <NumberField {...control} label="Quantity" />}</Field>

      {/* @ts-expect-error the hint belongs on the Field */}
      <NumberField aria-labelledby="qty" hint="Up to 10 per order." />

      {/* @ts-expect-error the error belongs on the Field */}
      <NumberField aria-labelledby="qty" error="Only 3 left." />

      {/* @ts-expect-error a name of its own instead of the Field's label */}
      <NumberField aria-label="Quantity" />

      {/* @ts-expect-error min above max */}
      <NumberField aria-labelledby="qty" min={10} max={1} />

      {/* @ts-expect-error min above max, in decimals */}
      <NumberField aria-labelledby="price" min={0.5} max={0.25} />

      {/* @ts-expect-error a step of 0 */}
      <NumberField aria-labelledby="qty" step={0} />

      {/* @ts-expect-error a negative step */}
      <NumberField aria-labelledby="qty" step={-1} />

      {/* @ts-expect-error a starting value above max */}
      <NumberField aria-labelledby="qty" max={10} defaultValue={12} />

      {/* @ts-expect-error a controlled value below min */}
      <NumberField aria-labelledby="qty" min={1} value={0} onValueChange={noop} />

      {/* @ts-expect-error value without onValueChange */}
      <NumberField aria-labelledby="qty" value={1} />

      {/* @ts-expect-error value and defaultValue together */}
      <NumberField aria-labelledby="qty" value={1} defaultValue={1} onValueChange={noop} />

      {/* @ts-expect-error the input is a text input the element makes a spinbutton */}
      <NumberField aria-labelledby="qty" type="number" />

      {/* @ts-expect-error the element owns aria-valuenow */}
      <NumberField aria-labelledby="qty" aria-valuenow={1} />

      {/* @ts-expect-error onChange is replaced by onValueChange */}
      <NumberField aria-labelledby="qty" onChange={noop} />

      {/* @ts-expect-error step buttons need both words */}
      <NumberField aria-labelledby="qty" stepButtons={{ decrease: 'Minder' }} />
    </>
  );
}
