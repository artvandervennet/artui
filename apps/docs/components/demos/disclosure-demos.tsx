'use client';

import { Disclosure } from '@artui/registry';
import { useState } from 'react';

// The stage centres its content in a flex row: the full-width wrapper keeps each disclosure as
// wide as it is in a page.

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function DisclosureUsageDemo() {
  return (
    <div className="w-full">
      <Disclosure summary="Show filters">
        <fieldset className="m-0 border-0 p-0">
          <legend className="font-medium">Colour</legend>
          <label className="mr-4">
            <input type="checkbox" name="colour" value="red" /> Red
          </label>
          <label>
            <input type="checkbox" name="colour" value="blue" /> Blue
          </label>
        </fieldset>
      </Disclosure>
    </div>
  );
}

export function DisclosureShowMoreDemo() {
  return (
    <div className="w-full">
      <p>Our studio started in a garage in 2009, with one press and two people.</p>
      <Disclosure summary="Show more" openSummary="Show less">
        <p>
          Ten years later we moved into the old print works on the canal. We still print every order
          there, on the same press.
        </p>
      </Disclosure>
    </div>
  );
}

export function DisclosureHeadingDemo() {
  return (
    <div className="w-full">
      <Disclosure summary="Delivery options" headingLevel={3}>
        <p>Pick-up point, home delivery or a parcel locker.</p>
      </Disclosure>
    </div>
  );
}

export function DisclosureControlledDemo() {
  const [open, setOpen] = useState(false);

  // Apply closes the panel from inside, as a filter form does once the filters are set.
  return (
    <div className="w-full">
      <Disclosure summary="Show filters" open={open} onOpenChange={setOpen}>
        <label className="mr-4">
          <input type="checkbox" name="in-stock" /> In stock only
        </label>
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          Apply
        </button>
      </Disclosure>
    </div>
  );
}

export function DisclosureGroupDemo() {
  return (
    <div className="w-full">
      <Disclosure summary="Shipping" name="disclosure-demo-faq">
        <p>Orders ship within 2 business days.</p>
      </Disclosure>
      <Disclosure summary="Returns" name="disclosure-demo-faq">
        <p>Return any item within 30 days of delivery.</p>
      </Disclosure>
    </div>
  );
}
