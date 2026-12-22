import { useState } from 'react';

import { Datepicker } from '@/components/ui/react/datepicker';

export function DutchDate() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Datum"
      value={date}
      onChange={setDate}
      locale="nl-BE"
    />
  );
}
