'use client';

import { DropdownMenu } from '@artui/registry';
import { useState } from 'react';

// copyLink and printPage are the real functions from the Usage code. The other examples
// call placeholders (openProfile, setTheme, publish, rename); here they write what they did into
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

export function DropdownMenuContextDemo() {
  const [result, setResult] = useState('');

  return (
    <>
      <DropdownMenu>
        <DropdownMenu.ContextTrigger
          menuLabel="File actions"
          className="rounded-lg border border-dashed border-fd-border p-6"
        >
          <button type="button" onClick={() => setResult('report.pdf opened.')}>
            report.pdf
          </button>
        </DropdownMenu.ContextTrigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => setResult('report.pdf renamed.')}>
            Rename
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => setResult('report.pdf duplicated.')}>
            Duplicate
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item onSelect={() => setResult('report.pdf deleted.')}>
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <output className={OUTPUT_CLASS}>{result}</output>
    </>
  );
}

export function DropdownMenuBarDemo() {
  const [result, setResult] = useState('');

  return (
    <>
      <DropdownMenu.Bar aria-label="Document">
        <DropdownMenu>
          <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setResult('New document.')}>New</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setResult('Saved.')}>Save</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenu.Trigger>Edit</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setResult('Undone.')}>Undo</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setResult('Redone.')}>Redo</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenu.Trigger>View</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Sub>
              <DropdownMenu.SubTrigger>Zoom</DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                <DropdownMenu.Item onSelect={() => setResult('Zoomed in.')}>
                  Zoom in
                </DropdownMenu.Item>
                <DropdownMenu.Item onSelect={() => setResult('Zoomed out.')}>
                  Zoom out
                </DropdownMenu.Item>
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
            <DropdownMenu.Item onSelect={() => setResult('Full screen.')}>
              Full screen
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </DropdownMenu.Bar>
      <output className={OUTPUT_CLASS}>{result}</output>
    </>
  );
}
