'use client';

import { Share } from '@artui/registry';
import { Share2 } from 'lucide-react';

export function ShareUsageDemo() {
  return (
    <Share
      url="/lists/kerst"
      text="Here is my wishlist."
      wordings={{ share: 'Share', copy: 'Copy link', copied: 'Copied' }}
    />
  );
}

export function ShareCopyOnlyDemo() {
  return (
    <Share
      url="/feeds/kerst.xml"
      copyOnly
      wordings={{ copy: 'Copy feed link', copied: 'Copied' }}
    />
  );
}

export function ShareIconDemo() {
  return <Share aria-label="Share this page" icon={<Share2 aria-hidden="true" />} />;
}
