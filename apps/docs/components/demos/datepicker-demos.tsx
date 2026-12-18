'use client';

import { Datepicker } from '@artui/registry';
import { useState } from 'react';

function isWeekend(day: Date): boolean {
  return day.getDay() === 0 || day.getDay() === 6;
}

export function DatepickerUsageDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return <Datepicker label="Appointment date" name="appointment" value={date} onChange={setDate} />;
}

export function DatepickerLocaleDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return <Datepicker label="Datum" value={date} onChange={setDate} locale="nl-BE" />;
}

export function DatepickerWeekStartDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return <Datepicker label="Check-in date" value={date} onChange={setDate} weekStart="sunday" />;
}

export function DatepickerMinMaxDemo() {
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

export function DatepickerDisableDatesDemo() {
  const [date, setDate] = useState<Date | null>(null);

  return (
    <Datepicker label="Delivery date" value={date} onChange={setDate} isDateDisabled={isWeekend} />
  );
}

export function DatepickerExternalErrorDemo() {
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
