'use client';

import { DropdownMenu } from '@artui/registry';
import { useState } from 'react';

export function DropdownMenuUsageDemo() {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>Share</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => navigator.clipboard.writeText(location.href)}>
          Copy link
        </DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={() => window.print()}>Print</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuSubmenuDemo() {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => {}}>Profile</DropdownMenu.Item>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger>Preferences</DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.Item onSelect={() => {}}>Light theme</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => {}}>Dark theme</DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuControlledDemo() {
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger>Share</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => navigator.clipboard.writeText(location.href)}>
          Copy link
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuDisabledItemsDemo() {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => {}}>Publish</DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => {}} disabled>
          Archive (unavailable)
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuContextDemo() {
  return (
    <DropdownMenu>
      <DropdownMenu.ContextTrigger
        menuLabel="File actions"
        className="rounded-lg border border-dashed border-fd-border p-6"
      >
        <button type="button">report.pdf</button>
      </DropdownMenu.ContextTrigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => {}}>Rename</DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => {}}>Delete</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function DropdownMenuBarDemo() {
  return (
    <DropdownMenu.Bar aria-label="Document">
      <DropdownMenu>
        <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => {}}>New</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => {}}>Save</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenu.Trigger>Edit</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => {}}>Undo</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => {}}>Redo</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    </DropdownMenu.Bar>
  );
}
