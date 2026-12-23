/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Meter } from '../../../components/meter/react/meter';

import type { ReactNode } from 'react';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <Meter label="Disk used" value={40} max={100} />
      <Meter aria-label="Battery" value={0.6} />
      <Meter aria-labelledby="storage-heading" value={0.4} />

      {/* a value text, with and without thresholds */}
      <Meter label="Score" value={7} min={0} max={10} valueText="7 out of 10" />
      <Meter label="Disk used" value={80} max={100} low={70} high={90} optimum={20} valueText="Almost full" />
      <Meter label="Password strength" value={1} max={4} high={3} valueText="Weak" />

      {/* meter attributes and a ref */}
      <Meter ref={createRef<HTMLMeterElement>()} id="disk" label="Disk used" value={40} max={100} className="wide" />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs label, aria-label or aria-labelledby */}
      <Meter value={40} max={100} />

      {/* @ts-expect-error label and aria-label are mutually exclusive */}
      <Meter label="Disk used" aria-label="Disk used" value={40} />

      {/* @ts-expect-error a meter always has a value */}
      <Meter label="Disk used" max={100} />

      {/* @ts-expect-error low, high or optimum colour the value: a value text must say it too */}
      <Meter label="Disk used" value={80} max={100} low={70} high={90} optimum={20} />

      {/* @ts-expect-error optimum alone colours the value too */}
      <Meter label="Disk used" value={80} max={100} optimum={20} />

      {/* @ts-expect-error aria-valuetext comes from valueText */}
      <Meter label="Disk used" value={40} max={100} aria-valuetext="40 GB" />

      {/* @ts-expect-error the browser reads the maximum from max */}
      <Meter label="Disk used" value={40} max={100} aria-valuemax={100} />
    </>
  );
}
