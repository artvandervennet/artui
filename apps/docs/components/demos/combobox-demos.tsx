'use client';

import { Combobox } from '@artui/registry';
import { useState } from 'react';

const PEOPLE = ['Jane Doe', 'James Roe', 'Jürgen Peeters', 'Amélie Claes', 'Noor Janssens'];

function searchPeople(query: string): Promise<string[]> {
  const matches = PEOPLE.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
  return new Promise((resolve) => setTimeout(() => resolve(matches), 400));
}

export function ComboboxUsageDemo() {
  return (
    <Combobox label="City" name="city" filter clearable>
      <Combobox.Option value="ant">Antwerp</Combobox.Option>
      <Combobox.Option value="bru">Bruges</Combobox.Option>
      <Combobox.Option value="bxl">Brussels</Combobox.Option>
      <Combobox.Option value="ghe">Ghent</Combobox.Option>
      <Combobox.Option value="leu">Leuven</Combobox.Option>
      <Combobox.Option value="lie">Liège</Combobox.Option>
      <Combobox.Option value="nam">Namur</Combobox.Option>
    </Combobox>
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
  const [people, setPeople] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  async function search(query: string) {
    setIsLoading(true);
    setPeople(await searchPeople(query));
    setIsLoading(false);
  }

  return (
    <Combobox label="Person" name="person" loading={isLoading} onQueryChange={search}>
      {people.map((name) => (
        <Combobox.Option key={name} value={name}>
          {name}
        </Combobox.Option>
      ))}
    </Combobox>
  );
}

export function ComboboxFreeTextDemo() {
  return (
    <Combobox label="Invite" name="invite" type="email" freeText filter>
      <Combobox.Option value="jane@example.com">jane@example.com</Combobox.Option>
      <Combobox.Option value="james@example.com">james@example.com</Combobox.Option>
      <Combobox.Option value="jurgen@example.com">jurgen@example.com</Combobox.Option>
    </Combobox>
  );
}

export function ComboboxTranslatedDemo() {
  return (
    <div lang="nl">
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
        <Combobox.Option value="ant">Antwerp</Combobox.Option>
        <Combobox.Option value="bru">Bruges</Combobox.Option>
        <Combobox.Option value="bxl">Brussels</Combobox.Option>
        <Combobox.Option value="ghe">Ghent</Combobox.Option>
        <Combobox.Option value="leu">Leuven</Combobox.Option>
        <Combobox.Option value="lie">Liège</Combobox.Option>
        <Combobox.Option value="nam">Namur</Combobox.Option>
      </Combobox>
    </div>
  );
}
