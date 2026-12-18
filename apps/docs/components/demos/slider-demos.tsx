'use client';

import { Slider } from '@artui/registry';
import { useState } from 'react';

export function SliderUsageDemo() {
  return (
    <Slider
      min={0}
      max={1000}
      step={10}
      defaultValue={250}
      aria-label="Maximum price"
      formatValue={(value) => `€${value}`}
    />
  );
}

export function SliderRangeDemo() {
  return (
    <Slider
      min={0}
      max={1000}
      step={10}
      defaultValue={[100, 750]}
      aria-label="Price range"
      thumbs={[{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }]}
    />
  );
}

export function SliderControlledDemo() {
  const [budget, setBudget] = useState(500);

  return (
    <Slider
      min={0}
      max={1000}
      step={10}
      value={budget}
      onValueChange={setBudget}
      aria-label="Budget"
      formatValue={(value) => `€${value}`}
    />
  );
}

export function SliderVerticalDemo() {
  return (
    <Slider
      min={0}
      max={100}
      step={1}
      defaultValue={50}
      orientation="vertical"
      aria-label="Volume"
    />
  );
}
