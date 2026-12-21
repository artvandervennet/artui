'use client';

import { Button, Tooltip } from '@artui/registry';
import type { ReactNode } from 'react';
import { useState } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function CopyIcon() {
  return (
    <Icon>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Icon>
  );
}

function EditIcon() {
  return (
    <Icon>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </Icon>
  );
}

function DeleteIcon() {
  return (
    <Icon>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </Icon>
  );
}

function BoldIcon() {
  return (
    <Icon>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
    </Icon>
  );
}

function ItalicIcon() {
  return (
    <Icon>
      <path d="M10 5h8M6 19h8M14 5l-4 14" />
    </Icon>
  );
}

function UnderlineIcon() {
  return (
    <Icon>
      <path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />
    </Icon>
  );
}

const BUTTON_CLASS =
  'inline-flex items-center justify-center min-h-11 min-w-11 px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function TooltipUsageDemo() {
  return (
    <div className="flex gap-2">
      <Tooltip kind="label" text="Copy link">
        <button type="button" className={BUTTON_CLASS}>
          <CopyIcon />
        </button>
      </Tooltip>
      <Tooltip kind="label" text="Edit">
        <button type="button" className={BUTTON_CLASS}>
          <EditIcon />
        </button>
      </Tooltip>
      <Tooltip kind="label" text="Delete">
        <button type="button" className={BUTTON_CLASS}>
          <DeleteIcon />
        </button>
      </Tooltip>
    </div>
  );
}

export function TooltipDescriptionDemo() {
  return (
    <Tooltip kind="description" text="Saves without publishing">
      <button type="button" className={BUTTON_CLASS}>
        Save draft
      </button>
    </Tooltip>
  );
}

export function TooltipToggleDemo() {
  const [styles, setStyles] = useState({ bold: false, italic: false, underline: false });

  function handlePressedChange(style: keyof typeof styles) {
    return (pressed: boolean) => setStyles((current) => ({ ...current, [style]: pressed }));
  }

  return (
    <div className="flex gap-1">
      <Tooltip kind="label" text="Bold" id="demo-bold-tip">
        <Button
          aria-labelledby="demo-bold-tip"
          icon={<BoldIcon />}
          pressed={styles.bold}
          onPressedChange={handlePressedChange('bold')}
        />
      </Tooltip>
      <Tooltip kind="label" text="Italic" id="demo-italic-tip">
        <Button
          aria-labelledby="demo-italic-tip"
          icon={<ItalicIcon />}
          pressed={styles.italic}
          onPressedChange={handlePressedChange('italic')}
        />
      </Tooltip>
      <Tooltip kind="label" text="Underline" id="demo-underline-tip">
        <Button
          aria-labelledby="demo-underline-tip"
          icon={<UnderlineIcon />}
          pressed={styles.underline}
          onPressedChange={handlePressedChange('underline')}
        />
      </Tooltip>
    </div>
  );
}

export function TooltipUnavailableDemo() {
  return (
    <Tooltip kind="description" text="Add a title first">
      <button
        type="button"
        aria-disabled="true"
        className={`${BUTTON_CLASS} text-[var(--artui-fg-muted)] cursor-not-allowed`}
        onClick={(event) => event.preventDefault()}
      >
        Publish
      </button>
    </Tooltip>
  );
}
