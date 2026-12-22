import { Combobox } from '@/components/ui/react/combobox';

const CITIES = [
  { value: 'ant', label: 'Antwerp' },
  { value: 'bru', label: 'Bruges' },
  { value: 'bxl', label: 'Brussels' },
  { value: 'ghe', label: 'Ghent' },
  { value: 'leu', label: 'Leuven' },
  { value: 'lie', label: 'Liège' },
  { value: 'nam', label: 'Namur' },
];

export function CityField() {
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
        {CITIES.map((city) => (
          <Combobox.Option key={city.value} value={city.value}>
            {city.label}
          </Combobox.Option>
        ))}
      </Combobox>
    </div>
  );
}
