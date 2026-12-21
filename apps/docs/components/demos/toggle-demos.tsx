'use client';

import { Toggle, ToggleGroup, ToggleGroupItem } from '@artui/registry';
import { useState } from 'react';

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

export function ToggleUsageDemo() {
  const [isMuted, setIsMuted] = useState(false);

  return (
    <Toggle pressed={isMuted} onPressedChange={setIsMuted}>
      Mute
    </Toggle>
  );
}

export function ToggleLikeDemo() {
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(12);

  function handlePressedChange(pressed: boolean) {
    setIsLiked(pressed);
    setLikes((count) => count + (pressed ? 1 : -1));
  }

  return (
    <Toggle
      aria-label="Like"
      icon={<HeartIcon />}
      pressedIcon={<HeartSolidIcon />}
      pressed={isLiked}
      onPressedChange={handlePressedChange}
      count={likes}
      countLabel="likes"
    />
  );
}

/** Saves for a second and fails every other time, to show the rollback. */
export function TogglePendingDemo() {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [shouldFail, setShouldFail] = useState(false);

  async function handlePressedChange(pressed: boolean) {
    setIsLiked(pressed);
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (shouldFail) setIsLiked(!pressed);
    setShouldFail(!shouldFail);
    setIsSaving(false);
  }

  return (
    <Toggle
      pressed={isLiked}
      onPressedChange={handlePressedChange}
      pending={isSaving}
      rollbackMessage="Like not saved"
      icon={<HeartIcon />}
    >
      Like
    </Toggle>
  );
}

export function ToggleGroupDemo() {
  const [align, setAlign] = useState<string | null>('left');

  return (
    <ToggleGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center">Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  );
}

export function ToggleGroupMultipleDemo() {
  const [styles, setStyles] = useState<string[]>(['bold']);

  return (
    <ToggleGroup type="multiple" aria-label="Text style" value={styles} onValueChange={setStyles}>
      <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      <ToggleGroupItem value="underline">Underline</ToggleGroupItem>
    </ToggleGroup>
  );
}
