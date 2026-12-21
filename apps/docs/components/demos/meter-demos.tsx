'use client';

import { Meter } from '@artui/registry';

export function MeterUsageDemo() {
  return (
    <div className="w-full max-w-sm">
      <Meter
        label="Videos"
        value={80}
        max={100}
        low={70}
        high={90}
        optimum={20}
        valueText="80 of 100 GB, almost full"
      />
    </div>
  );
}

export function MeterStrengthDemo() {
  return (
    <div className="w-full max-w-sm">
      <Meter
        label="Password strength"
        value={1}
        max={4}
        low={2}
        high={3}
        optimum={4}
        valueText="Weak"
      />
    </div>
  );
}
