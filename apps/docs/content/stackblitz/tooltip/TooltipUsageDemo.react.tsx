import type { SVGProps } from 'react';

import { Tooltip } from '@/components/ui/react/tooltip';

function copyLink() {
  navigator.clipboard.writeText(location.href);
}

function CopyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

export function CopyLink() {
  return (
    <Tooltip kind="label" text="Copy link">
      <button type="button" onClick={copyLink}>
        <CopyIcon aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
