'use client';

import { Datepicker } from '@artui/registry';
import { useState } from 'react';

export function DatepickerUsageDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return <Datepicker label="Appointment date" name="appointment" value={date} onChange={setDate} />;
}

export function DatepickerLocaleDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return <Datepicker label="Datum" name="datum" value={date} onChange={setDate} locale="nl-BE" />;
}

export function DatepickerWeekStartDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Check-in date"
      name="check-in"
      value={date}
      onChange={setDate}
      weekStart="sunday"
    />
  );
}

export function DatepickerMinMaxDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Event date"
      name="event-date"
      value={date}
      onChange={setDate}
      min={new Date(2026, 0, 1)}
      max={new Date(2026, 11, 31)}
    />
  );
}

export function DatepickerDisableDatesDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Delivery date"
      name="delivery-date"
      value={date}
      onChange={setDate}
      isDateDisabled={(day) => day.getDay() === 0 || day.getDay() === 6}
    />
  );
}

export function DatepickerExternalErrorDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker
      label="Birth date"
      name="birth-date"
      value={date}
      onChange={setDate}
      error="This date is already booked."
    />
  );
}
