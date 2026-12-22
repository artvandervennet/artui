import { useState } from 'react';

import { DropdownMenu } from '@/components/ui/react/dropdown-menu';

export function AccountMenu() {
  const [result, setResult] = useState('');

  function openProfile() {
    setResult('Profile opened.');
  }

  function setTheme(theme: 'light' | 'dark') {
    setResult(`Theme set to ${theme}.`);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={openProfile}>Profile</DropdownMenu.Item>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger>Preferences</DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent>
              <DropdownMenu.Item onSelect={() => setTheme('light')}>Light theme</DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setTheme('dark')}>Dark theme</DropdownMenu.Item>
            </DropdownMenu.SubContent>
          </DropdownMenu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu>
      <output>{result}</output>
    </>
  );
}
