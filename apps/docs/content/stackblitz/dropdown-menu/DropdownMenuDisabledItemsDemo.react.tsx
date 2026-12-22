import { useState } from 'react';

import { DropdownMenu } from '@/components/ui/react/dropdown-menu';

export function ActionsMenu() {
  const [result, setResult] = useState('');

  function publish() {
    setResult('Published.');
  }

  function archive() {
    setResult('Archived.');
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={publish}>Publish</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={archive} disabled>Archive (unavailable)</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <output>{result}</output>
    </>
  );
}
