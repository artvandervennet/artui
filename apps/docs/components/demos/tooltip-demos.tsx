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

function BoldIcon() {
  return (
    <Icon>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
    </Icon>
  );
}

const BUTTON_CLASS =
  'inline-flex items-center justify-center min-h-11 min-w-11 px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function TooltipUsageDemo() {
  return (
    <Tooltip kind="label" text="Copy link">
      <button type="button" className={BUTTON_CLASS}>
        <CopyIcon />
      </button>
    </Tooltip>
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
  const [isBold, setIsBold] = useState(false);

  return (
    <Tooltip kind="label" text="Bold" id="demo-bold-tip">
      <Button
        aria-labelledby="demo-bold-tip"
        icon={<BoldIcon />}
        pressed={isBold}
        onPressedChange={setIsBold}
      />
    </Tooltip>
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
