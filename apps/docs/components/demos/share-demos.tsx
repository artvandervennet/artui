'use client';

import type { ShareDetail } from '@artui/registry';
import { Share } from '@artui/registry';
import { useState } from 'react';

// The demos share this page, so a press on a desktop without a share sheet copies its address.

const SHARE_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
);

const VIA_TEXT: Record<ShareDetail['via'], string> = {
  sheet: 'Shared through the share sheet.',
  clipboard: 'Copied to the clipboard.',
  manual: 'Shown in a field to copy by hand.',
};

export function ShareUsageDemo() {
  const [detail, setDetail] = useState<ShareDetail | null>(null);

  return (
    <div className="flex flex-col items-start gap-3">
      <Share
        text="Here is the artui share component."
        wordings={{ share: 'Share', copy: 'Copy link', copied: 'Copied' }}
        icon={SHARE_ICON}
        onShare={setDetail}
      />
      <output className="text-sm text-fd-muted-foreground">
        {detail ? VIA_TEXT[detail.via] : ''}
      </output>
    </div>
  );
}

export function ShareCopyOnlyDemo() {
  return <Share copyOnly wordings={{ copy: 'Copy link', copied: 'Copied' }} />;
}

export function ShareIconDemo() {
  return <Share aria-label="Share this page" icon={SHARE_ICON} />;
}
