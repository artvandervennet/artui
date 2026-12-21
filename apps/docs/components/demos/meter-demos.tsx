'use client';

import { Meter } from '@artui/registry';

export function MeterUsageDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Meter
        label="Photos"
        value={40}
        max={100}
        low={70}
        high={90}
        optimum={20}
        valueText="40 of 100 GB"
      />
      <Meter
        label="Videos"
        value={80}
        max={100}
        low={70}
        high={90}
        optimum={20}
        valueText="80 of 100 GB, almost full"
      />
      <Meter
        label="Backups"
        value={96}
        max={100}
        low={70}
        high={90}
        optimum={20}
        valueText="96 of 100 GB, full"
      />
    </div>
  );
}

export function MeterStrengthDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Meter
        label="Old password strength"
        value={1}
        max={4}
        low={2}
        high={3}
        optimum={4}
        valueText="Weak"
      />
      <Meter
        label="New password strength"
        value={4}
        max={4}
        low={2}
        high={3}
        optimum={4}
        valueText="Strong"
      />
    </div>
  );
}
