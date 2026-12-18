'use client';

import { DropdownMenu } from '@artui/registry';
import { useState } from 'react';

// copyLink and printPage are the real functions from the Usage code. The submenu and disabled
// examples call placeholders (openProfile, setTheme, publish); here they write what they did into
// an <output>, so the reader sees that the item ran.

const OUTPUT_CLASS = 'text-sm text-fd-muted-foreground';

function copyLink() {
  navigator.clipboard.writeText(location.href);
}

function printPage() {
  window.print();
}

export function DropdownMenuUsageDemo() {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>Share</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={copyLink}>Copy link</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={printPage}>Print</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuSubmenuDemo() {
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
      <output className={OUTPUT_CLASS}>{result}</output>
    </>
  );
}

export function DropdownMenuControlledDemo() {
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger>Share</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={copyLink}>Copy link</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuDisabledItemsDemo() {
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
          <DropdownMenu.Item onSelect={archive} disabled>
            Archive (unavailable)
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <output className={OUTPUT_CLASS}>{result}</output>
    </>
  );
}
