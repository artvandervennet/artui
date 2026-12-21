/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Combobox } from '../../../components/combobox/react/combobox';

import type { ReactNode } from 'react';

const noop = (): void => {};

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <Combobox label="City" filter>
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>
      <Combobox aria-label="City">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>
      <Combobox aria-labelledby="city-label">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* async, free text, a rich option with a label, a group */}
      <Combobox
        ref={createRef<HTMLInputElement>()}
        label="Person"
        type="email"
        name="person"
        value="u1"
        onValueChange={noop}
        onQueryChange={noop}
        onOpenChange={noop}
        loading
        freeText
        clearable
        placeholder="Name or email"
        required
        className="field"
        aria-describedby="person-hint"
      >
        <Combobox.Group label="Friends">
          <Combobox.Option value="u1" label="Jane Doe">
            <img src="" alt="" />
            <span>Jane Doe</span>
          </Combobox.Option>
        </Combobox.Group>
      </Combobox>

      {/* every string the user meets */}
      <Combobox
        label="Stad"
        clearLabel="Wissen"
        loadingMessage="Laden…"
        noResultsMessage="Geen resultaten."
        resultsMessage="{count} resultaten."
        oneResultMessage="1 resultaat."
        invalidMessage="Kies een stad uit de lijst."
      >
        <Combobox.Option value="bru">Brussel</Combobox.Option>
      </Combobox>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs label, aria-label or aria-labelledby */}
      <Combobox>
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error label and aria-label are mutually exclusive */}
      <Combobox label="City" aria-label="City">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error aria-label and aria-labelledby are mutually exclusive */}
      <Combobox aria-label="City" aria-labelledby="city-label">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error a combobox edits text, not numbers */}
      <Combobox label="Amount" type="number">
        <Combobox.Option value="1">One</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error the element owns the role */}
      <Combobox label="City" role="textbox">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error a native datalist would show next to the listbox */}
      <Combobox label="City" list="cities">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      {/* @ts-expect-error resultsMessage needs {count} */}
      <Combobox label="City" resultsMessage="Results.">
        <Combobox.Option value="bru">Brussels</Combobox.Option>
      </Combobox>

      <Combobox label="Person">
        {/* @ts-expect-error a rich option needs a label */}
        <Combobox.Option value="u1">
          <img src="" alt="" />
        </Combobox.Option>
      </Combobox>

      <Combobox label="City">
        {/* @ts-expect-error a group needs a label */}
        <Combobox.Group>
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox.Group>
      </Combobox>

      <Combobox label="City">
        {/* @ts-expect-error an option needs a value */}
        <Combobox.Option>Brussels</Combobox.Option>
      </Combobox>
    </>
  );
}
