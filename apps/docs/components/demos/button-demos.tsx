'use client';

import { Button, ButtonGroup } from '@artui/registry';
import { useState } from 'react';

export function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

function HeartSolidIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

// The demo's stand-in for a request to the server.
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ButtonUsageDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="grid gap-2 justify-items-start">
      <Button onClick={() => setCount((value) => value + 1)}>Add to basket</Button>
      <p className="m-0 text-sm opacity-75">In basket: {count}</p>
    </div>
  );
}

export function ButtonIconDemo() {
  const [message, setMessage] = useState('');

  return (
    <div className="grid gap-2 justify-items-start">
      <div className="flex gap-3">
        <Button
          aria-label="Delete list"
          icon={<TrashIcon />}
          onClick={() => setMessage('List deleted')}
        />
        <Button icon={<DownloadIcon />} onClick={() => setMessage('Download started')}>
          Download
        </Button>
      </div>
      <p role="status" className="m-0 text-sm">
        {message}
      </p>
    </div>
  );
}

export function ButtonPendingDemo() {
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSave() {
    setIsSaving(true);
    setMessage('');
    await wait(1500);
    setIsSaving(false);
    setMessage('Saved');
  }

  return (
    <div className="grid gap-2 justify-items-start">
      <Button pending={isSaving} pendingLabel="Saving changes" onClick={handleSave}>
        Save changes
      </Button>
      <p role="status" className="m-0 text-sm">
        {message}
      </p>
    </div>
  );
}

export function ButtonDisabledDemo() {
  return (
    <div className="grid gap-2 justify-items-start">
      <Button disabled focusableWhenDisabled aria-describedby="publish-why">
        Publish
      </Button>
      <p id="publish-why" className="m-0 text-sm opacity-75">
        Add a title before you publish.
      </p>
    </div>
  );
}

/** Saves for a second and fails every other time, to show the rollback. */
export function ButtonToggleDemo() {
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(12);
  const [isSaving, setIsSaving] = useState(false);
  const [shouldFail, setShouldFail] = useState(false);

  async function like(pressed: boolean) {
    setIsLiked(pressed);
    setLikes((count) => count + (pressed ? 1 : -1));
    setIsSaving(true);
    await wait(1000);
    if (shouldFail) {
      setIsLiked(!pressed);
      setLikes((count) => count + (pressed ? -1 : 1));
    }
    setShouldFail(!shouldFail);
    setIsSaving(false);
  }

  return (
    <Button
      aria-label="Like"
      icon={<HeartIcon />}
      pressedIcon={<HeartSolidIcon />}
      pressed={isLiked}
      onPressedChange={like}
      pending={isSaving}
      rollbackMessage="Like not saved"
      count={likes}
      countLabel="likes"
    />
  );
}

export function ButtonGroupDemo() {
  const [align, setAlign] = useState<string | null>('left');

  return (
    <ButtonGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
      <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
      <ButtonGroup.Item value="right">Right</ButtonGroup.Item>
    </ButtonGroup>
  );
}
