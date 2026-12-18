'use client';

import { Select } from '@artui/registry';
import { useState } from 'react';

const TEXT_CLASS = 'text-sm text-fd-muted-foreground';

export function SelectUsageDemo() {
  const [country, setCountry] = useState('be');

  return (
    <>
      <Select aria-label="Country" value={country} onValueChange={setCountry}>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
        <Select.Option value="fr">France</Select.Option>
      </Select>
      <p className={TEXT_CLASS}>Selected: {country}</p>
    </>
  );
}

export function SelectMultiDemo() {
  const [countries, setCountries] = useState<readonly string[]>(['be']);

  return (
    <>
      <Select multiple name="countries" value={countries} onValueChange={setCountries}>
        <Select.Control aria-label="Countries" />
        <Select.Content>
          <Select.Option value="be">Belgium</Select.Option>
          <Select.Option value="nl">Netherlands</Select.Option>
          <Select.Option value="fr" disabled>
            France
          </Select.Option>
        </Select.Content>
      </Select>
      <p className={TEXT_CLASS}>Selected: {countries.join(', ')}</p>
    </>
  );
}

export function SelectGroupsDemo() {
  return (
    <Select multiple defaultValue={['be']} name="countries">
      <Select.Control>Countries</Select.Control>
      <Select.Content>
        <Select.Group label="Benelux">
          <Select.Option value="be">Belgium</Select.Option>
          <Select.Option value="nl">Netherlands</Select.Option>
        </Select.Group>
        <Select.Group label="Other">
          <Select.Option value="fr">France</Select.Option>
        </Select.Group>
      </Select.Content>
    </Select>
  );
}

export function SelectClearAllDemo() {
  return (
    <Select multiple defaultValue={['be', 'nl']} name="countries">
      <Select.Control aria-label="Countries" showClearAll clearAllLabel="Clear all countries" />
      <Select.Content>
        <Select.Option value="be">Belgium</Select.Option>
        <Select.Option value="nl">Netherlands</Select.Option>
      </Select.Content>
    </Select>
  );
}

export function SelectRemoveLabelDemo() {
  return (
    <Select multiple defaultValue={['be']} name="pays">
      <Select.Control aria-label="Pays" removeLabel={(label) => `Supprimer ${label}`} />
      <Select.Content>
        <Select.Option value="be">Belgique</Select.Option>
        <Select.Option value="fr">France</Select.Option>
      </Select.Content>
    </Select>
  );
}
