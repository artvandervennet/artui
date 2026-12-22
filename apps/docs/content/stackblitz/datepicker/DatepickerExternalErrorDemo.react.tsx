import { useState } from 'react';

import { Datepicker } from '@/components/ui/react/datepicker';

export function BirthDate() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Birth date"
      value={date}
      onChange={setDate}
      error="This date is already booked."
    />
  );
}
