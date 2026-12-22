import { useState } from 'react';

import { DropdownMenu } from '@/components/ui/react/dropdown-menu';

export function DocumentMenubar() {
  const [result, setResult] = useState('');

  function newDocument() {
    setResult('New document.');
  }

  function save() {
    setResult('Saved.');
  }

  function undo() {
    setResult('Undone.');
  }

  function redo() {
    setResult('Redone.');
  }

  return (
    <>
      <DropdownMenu.Bar aria-label="Document">
        <DropdownMenu>
          <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={newDocument}>New</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={save}>Save</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenu.Trigger>Edit</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={undo}>Undo</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={redo}>Redo</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </DropdownMenu.Bar>
      <output>{result}</output>
    </>
  );
}
