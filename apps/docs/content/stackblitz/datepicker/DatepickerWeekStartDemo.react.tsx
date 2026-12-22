import { useState } from 'react';

import { Datepicker } from '@/components/ui/react/datepicker';

export function CheckInDate() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Check-in date"
      value={date}
      onChange={setDate}
      weekStart="sunday"
    />
  );
}
