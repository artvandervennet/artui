import { useState } from 'react';

import { Button } from '@/components/ui/react/button';
import { Tooltip } from '@/components/ui/react/tooltip';

function BoldIcon() {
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
    >
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
    </svg>
  );
}

export function BoldToggle() {
  const [isBold, setIsBold] = useState(false);

  return (
    <Tooltip kind="label" text="Bold" id="bold-tip">
      <Button aria-labelledby="bold-tip" icon={<BoldIcon />} pressed={isBold} onPressedChange={setIsBold} />
    </Tooltip>
  );
}
