import { Meter } from '@/components/ui/react/meter';

export function StorageExample() {
  return <Storage used={80} />;
}

export function Storage({ used }: { used: number }) {
  return (
    <Meter
      label="Videos"
      value={used}
      max={100}
      low={70}
      high={90}
      optimum={20}
      valueText={`${used} of 100 GB${used > 90 ? ', full' : used > 70 ? ', almost full' : ''}`}
    />
  );
}
