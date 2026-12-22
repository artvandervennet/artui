import { useState } from 'react';

import { DropdownMenu } from '@/components/ui/react/dropdown-menu';

export function FileContextMenu() {
  const [result, setResult] = useState('');

  function openFile() {
    setResult('report.pdf opened.');
  }

  function rename() {
    setResult('report.pdf renamed.');
  }

  function remove() {
    setResult('report.pdf deleted.');
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenu.ContextTrigger menuLabel="File actions">
          <button type="button" onClick={openFile}>report.pdf</button>
        </DropdownMenu.ContextTrigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={rename}>Rename</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={remove}>Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <output>{result}</output>
    </>
  );
}
