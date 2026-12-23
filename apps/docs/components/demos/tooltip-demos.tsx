'use client';

import { Button, Tooltip } from '@artui/registry';
import { Bold, Copy } from 'lucide-react';

const BUTTON_CLASS =
  'inline-flex items-center justify-center min-h-11 min-w-11 px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function TooltipUsageDemo() {
  return (
    <Tooltip kind="label" text="Copy link">
      <button type="button" className={BUTTON_CLASS}>
        <Copy aria-hidden="true" />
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
  return (
    <Tooltip kind="label" text="Bold" id="bold-tip">
      <Button
        aria-labelledby="bold-tip"
        icon={<Bold aria-hidden="true" />}
        defaultPressed={false}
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
      >
        Publish
      </button>
    </Tooltip>
  );
}
