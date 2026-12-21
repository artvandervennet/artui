'use client';

import { Combobox } from '@artui/registry';
import { useEffect, useRef, useState } from 'react';

const CITIES = [
  { value: 'ant', label: 'Antwerp' },
  { value: 'bru', label: 'Bruges' },
  { value: 'bxl', label: 'Brussels' },
  { value: 'ghe', label: 'Ghent' },
  { value: 'leu', label: 'Leuven' },
  { value: 'lie', label: 'Liège' },
  { value: 'nam', label: 'Namur' },
];

interface Person {
  id: string;
  name: string;
  email: string;
}

const PEOPLE: readonly Person[] = [
  { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
  { id: 'u2', name: 'James Roe', email: 'james@example.com' },
  { id: 'u3', name: 'Jürgen Peeters', email: 'jurgen@example.com' },
  { id: 'u4', name: 'Amélie Claes', email: 'amelie@example.com' },
  { id: 'u5', name: 'Noor Janssens', email: 'noor@example.com' },
];

const SEARCH_DELAY_MS = 400;
const collator = new Intl.Collator('en', { sensitivity: 'base', usage: 'search' });

export function ComboboxUsageDemo() {
  return (
    <form onSubmit={(event) => event.preventDefault()} className="grid gap-3 justify-items-start">
      <Combobox label="City" name="city" filter clearable>
        {CITIES.map((city) => (
          <Combobox.Option key={city.value} value={city.value}>
            {city.label}
          </Combobox.Option>
        ))}
      </Combobox>
      <button type="submit">Save</button>
    </form>
  );
}

export function ComboboxGroupsDemo() {
  return (
    <Combobox label="City" name="city" filter>
      <Combobox.Group label="Flanders">
        <Combobox.Option value="ant">Antwerp</Combobox.Option>
        <Combobox.Option value="bru">Bruges</Combobox.Option>
        <Combobox.Option value="ghe">Ghent</Combobox.Option>
        <Combobox.Option value="leu">Leuven</Combobox.Option>
      </Combobox.Group>
      <Combobox.Group label="Wallonia">
        <Combobox.Option value="lie">Liège</Combobox.Option>
        <Combobox.Option value="nam">Namur</Combobox.Option>
      </Combobox.Group>
    </Combobox>
  );
}

export function ComboboxAsyncDemo() {
  const [personId, setPersonId] = useState('');
  const { people, isLoading, search } = usePeopleSearch();

  return (
    <div className="grid gap-2 justify-items-start">
      <Combobox
        label="Person"
        name="person"
        loading={isLoading}
        onQueryChange={search}
        onValueChange={setPersonId}
      >
        {people.map((person) => (
          <Combobox.Option key={person.id} value={person.id} label={person.name}>
            <span
              aria-hidden="true"
              className="inline-grid size-8 shrink-0 place-items-center rounded-full bg-fd-muted text-xs font-semibold"
            >
              {getInitials(person.name)}
            </span>
            <span className="grid">
              {person.name}
              <small className="opacity-75">{person.email}</small>
            </span>
          </Combobox.Option>
        ))}
      </Combobox>
      <p className="m-0 text-sm opacity-75">Value: {personId || '(none)'}</p>
    </div>
  );
}

export function ComboboxFreeTextDemo() {
  return (
    <Combobox label="Invite" name="invite" type="email" freeText filter>
      {PEOPLE.slice(0, 3).map((person) => (
        <Combobox.Option key={person.id} value={person.email}>
          {person.email}
        </Combobox.Option>
      ))}
    </Combobox>
  );
}

export function ComboboxTranslatedDemo() {
  return (
    <Combobox
      label="Stad"
      name="stad"
      filter
      clearable
      clearLabel="Wissen"
      resultsMessage="{count} resultaten beschikbaar."
      oneResultMessage="1 resultaat beschikbaar."
      noResultsMessage="Geen resultaten."
      loadingMessage="Laden…"
      invalidMessage="Kies een van de suggesties."
    >
      {CITIES.map((city) => (
        <Combobox.Option key={city.value} value={city.value}>
          {city.label}
        </Combobox.Option>
      ))}
    </Combobox>
  );
}

// Stands in for a server search: answers after a delay, and drops an answer
// that a newer query has overtaken.
function usePeopleSearch() {
  const [people, setPeople] = useState<readonly Person[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(query: string) {
    clearTimeout(timer.current);
    const text = query.trim();
    if (text === '') {
      setPeople([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    timer.current = setTimeout(() => {
      setPeople(
        PEOPLE.filter((person) => contains(person.name, text) || contains(person.email, text)),
      );
      setIsLoading(false);
    }, SEARCH_DELAY_MS);
  }

  return { people, isLoading, search };
}

function contains(text: string, query: string): boolean {
  for (let start = 0; start + query.length <= text.length; start++) {
    if (collator.compare(text.slice(start, start + query.length), query) === 0) return true;
  }
  return false;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('');
}
