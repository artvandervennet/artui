'use client';

import { Accordion } from '@artui/registry';
import { useState } from 'react';

// The stage centres its content in a flex row: the full-width wrapper keeps each accordion as
// wide as it is in a page.

export function AccordionUsageDemo() {
  return (
    <div className="w-full">
      <Accordion headingLevel={3}>
        <Accordion.Item value="shipping">
          <Accordion.Header>
            <Accordion.Trigger>Shipping and delivery</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Orders ship within 2 business days.</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="returns">
          <Accordion.Header>
            <Accordion.Trigger>Returns and refunds</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Return any item within 30 days of delivery for a full refund.</p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
}

export function AccordionMultiExpandDemo() {
  return (
    <div className="w-full">
      <Accordion type="multiple" headingLevel={3}>
        <Accordion.Item value="keyboard">
          <Accordion.Header>
            <Accordion.Trigger>Keyboard navigation</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Tab moves between headers. The arrow keys scroll the page.</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="screen-readers">
          <Accordion.Header>
            <Accordion.Trigger>Screen readers</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Each item is a heading, so screen reader users can move between items by heading.</p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
}

export function AccordionDisabledItemDemo() {
  return (
    <div className="w-full">
      <Accordion headingLevel={3}>
        <Accordion.Item value="account">
          <Accordion.Header>
            <Accordion.Trigger>Account</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Change your email address and password.</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="billing" disabled>
          <Accordion.Header>
            <Accordion.Trigger>Billing (upgrade required)</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Available on Pro and Enterprise plans.</p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
}

export function AccordionControlledDemo() {
  const [open, setOpen] = useState('shipping');

  return (
    <div className="w-full">
      <Accordion value={open} onValueChange={setOpen} headingLevel={3}>
        <Accordion.Item value="shipping">
          <Accordion.Header>
            <Accordion.Trigger>Shipping and delivery</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Orders ship within 2 business days.</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="returns">
          <Accordion.Header>
            <Accordion.Trigger>Returns and refunds</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>Return any item within 30 days of delivery for a full refund.</p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
}
