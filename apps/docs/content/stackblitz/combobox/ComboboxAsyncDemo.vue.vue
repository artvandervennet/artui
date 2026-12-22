<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';

import Combobox from '@/components/ui/vue/combobox.vue';
import ComboboxOption from '@/components/ui/vue/combobox-option.vue';

interface Person {
  id: string;
  name: string;
  email: string;
}

const PEOPLE: Person[] = [
  { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
  { id: 'u2', name: 'James Roe', email: 'james@example.com' },
  { id: 'u3', name: 'Jürgen Peeters', email: 'jurgen@example.com' },
  { id: 'u4', name: 'Amélie Claes', email: 'amelie@example.com' },
  { id: 'u5', name: 'Noor Janssens', email: 'noor@example.com' },
];

const SEARCH_DELAY_MS = 400;
const collator = new Intl.Collator('en', { sensitivity: 'base', usage: 'search' });

const personId = ref('');
const { people, isLoading, search } = usePeopleSearch();

// Stands in for a server search: it answers after a delay, and a newer query cancels the one before.
function usePeopleSearch() {
  const people = ref<Person[]>([]);
  const isLoading = ref(false);
  let timer: number | undefined;

  onBeforeUnmount(() => window.clearTimeout(timer));

  function search(query: string) {
    window.clearTimeout(timer);
    const text = query.trim();
    if (text === '') {
      people.value = [];
      isLoading.value = false;
      return;
    }
    isLoading.value = true;
    timer = window.setTimeout(() => {
      people.value = PEOPLE.filter((person) => contains(person.name, text) || contains(person.email, text));
      isLoading.value = false;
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
</script>

<template>
  <Combobox v-model="personId" label="Person" name="person" :loading="isLoading" @query-change="search">
    <ComboboxOption v-for="person in people" :key="person.id" :value="person.id" :label="person.name">
      <span aria-hidden="true">{{ getInitials(person.name) }}</span>
      <span>{{ person.name }} <small>{{ person.email }}</small></span>
    </ComboboxOption>
  </Combobox>
  <p>Value: {{ personId || '(none)' }}</p>
</template>
