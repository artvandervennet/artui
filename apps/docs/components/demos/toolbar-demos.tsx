'use client';

import {
  Button,
  DropdownMenu,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
} from '@artui/registry';
import { useState } from 'react';

export function ToolbarUsageDemo() {
  const [message, setMessage] = useState('');

  return (
    <div className="grid gap-3 justify-items-start">
      <Toolbar aria-label="Edit">
        <Button onClick={() => setMessage('Undone')}>Undo</Button>
        <Button onClick={() => setMessage('Redone')}>Redo</Button>
        <Toolbar.Separator />
        <Button onClick={() => setMessage('Copied')}>Copy</Button>
        <Button onClick={() => setMessage('Pasted')}>Paste</Button>
      </Toolbar>
      <p role="status" className="m-0 text-sm">
        {message}
      </p>
    </div>
  );
}

export function ToolbarTogglesDemo() {
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderlined, setIsUnderlined] = useState(false);
  const [align, setAlign] = useState<string | null>('left');

  return (
    <div className="grid gap-3 w-full max-w-md">
      <Toolbar aria-label="Text formatting" aria-controls="toolbar-toggles-preview">
        <Toolbar.Group aria-label="Style">
          <Toggle pressed={isBold} onPressedChange={setIsBold}>
            Bold
          </Toggle>
          <Toggle pressed={isItalic} onPressedChange={setIsItalic}>
            Italic
          </Toggle>
          <Toggle pressed={isUnderlined} onPressedChange={setIsUnderlined}>
            Underline
          </Toggle>
        </Toolbar.Group>
        <Toolbar.Separator />
        <ToggleGroup type="single" aria-label="Alignment" value={align} onValueChange={setAlign}>
          <ToggleGroupItem value="left">Left</ToggleGroupItem>
          <ToggleGroupItem value="center">Center</ToggleGroupItem>
          <ToggleGroupItem value="right">Right</ToggleGroupItem>
        </ToggleGroup>
      </Toolbar>
      <p
        id="toolbar-toggles-preview"
        className="m-0 rounded border p-3"
        style={{
          fontWeight: isBold ? 700 : 400,
          fontStyle: isItalic ? 'italic' : 'normal',
          textDecoration: isUnderlined ? 'underline' : 'none',
          textAlign: (align ?? 'left') as 'left' | 'center' | 'right',
        }}
      >
        The quick brown fox jumps over the lazy dog.
      </p>
    </div>
  );
}

export function ToolbarMenuDemo() {
  const [message, setMessage] = useState('');

  return (
    <div className="grid gap-3 justify-items-start">
      <Toolbar aria-label="Document">
        <Button onClick={() => setMessage('Saved')}>Save</Button>
        <DropdownMenu>
          <DropdownMenu.Trigger>Insert</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setMessage('Link inserted')}>Link</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setMessage('Image inserted')}>
              Image
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setMessage('Table inserted')}>
              Table
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
        <Button onClick={() => setMessage('Shared')}>Share</Button>
      </Toolbar>
      <p role="status" className="m-0 text-sm">
        {message}
      </p>
    </div>
  );
}

export function ToolbarVerticalDemo() {
  const [tool, setTool] = useState<string | null>('pen');
  const [zoom, setZoom] = useState(100);

  return (
    <div className="flex gap-4 items-start">
      <Toolbar aria-label="Drawing tools" orientation="vertical">
        <ToggleGroup type="single" aria-label="Tool" value={tool} onValueChange={setTool}>
          <ToggleGroupItem value="pen">Pen</ToggleGroupItem>
          <ToggleGroupItem value="eraser">Eraser</ToggleGroupItem>
        </ToggleGroup>
        <Toolbar.Separator />
        <Button onClick={() => setZoom((value) => value + 10)}>Zoom in</Button>
        <Button onClick={() => setZoom((value) => Math.max(10, value - 10))}>Zoom out</Button>
      </Toolbar>
      <p role="status" className="m-0 text-sm">
        Zoom {zoom}%
      </p>
    </div>
  );
}
