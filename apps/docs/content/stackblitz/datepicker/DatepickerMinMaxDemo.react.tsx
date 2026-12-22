import { useState } from 'react';

import { Datepicker } from '@/components/ui/react/datepicker';

export function EventDate() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Event date"
      value={date}
      onChange={setDate}
      min={new Date(2026, 0, 1)}
      max={new Date(2026, 11, 31)}
    />
  );
}
