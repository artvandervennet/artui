import { useState } from 'react';

import { Datepicker } from '@/components/ui/react/datepicker';

export function DeliveryDate() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Delivery date"
      value={date}
      onChange={setDate}
      isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
    />
  );
}
