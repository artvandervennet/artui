import { useEffect, useRef, useState } from 'react';

import { Combobox } from '@/components/ui/react/combobox';

const PEOPLE = [
  { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
  { id: 'u2', name: 'James Roe', email: 'james@example.com' },
  { id: 'u3', name: 'Jürgen Peeters', email: 'jurgen@example.com' },
  { id: 'u4', name: 'Amélie Claes', email: 'amelie@example.com' },
  { id: 'u5', name: 'Noor Janssens', email: 'noor@example.com' },
];

const SEARCH_DELAY_MS = 400;
const collator = new Intl.Collator('en', { sensitivity: 'base', usage: 'search' });

export function PersonPicker() {
  const [personId, setPersonId] = useState('');
  const { people, isLoading, search } = usePeopleSearch();

  return (
    <>
      <Combobox label="Person" name="person" loading={isLoading} onQueryChange={search} onValueChange={setPersonId}>
        {people.map((person) => (
          <Combobox.Option key={person.id} value={person.id} label={person.name}>
            <span aria-hidden="true">{getInitials(person.name)}</span>
            <span>
              {person.name} <small>{person.email}</small>
            </span>
          </Combobox.Option>
        ))}
      </Combobox>
      <p>Value: {personId || '(none)'}</p>
    </>
  );
}

// Stands in for a server search: it answers after a delay, and a newer query cancels the one before.
function usePeopleSearch() {
  const [people, setPeople] = useState<typeof PEOPLE>([]);
  const [isLoading, setIsLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function search(query: string) {
    window.clearTimeout(timer.current);
    const text = query.trim();
    if (text === '') {
      setPeople([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    timer.current = window.setTimeout(() => {
      setPeople(PEOPLE.filter((person) => contains(person.name, text) || contains(person.email, text)));
      setIsLoading(false);
    }, SEARCH_DELAY_MS);
  }

  return { people, isLoading, search };
}

// Compares with the collator, so "jur" finds "Jürgen".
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
