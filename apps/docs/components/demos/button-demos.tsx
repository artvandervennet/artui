'use client';

import { Button, ButtonGroup } from '@artui/registry';
import { Download, Heart, Trash2 } from 'lucide-react';
import { useState } from 'react';

function save(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1500));
}

export function ButtonUsageDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="grid gap-2 justify-items-start">
      <Button onClick={() => setCount(count + 1)}>Add to basket</Button>
      <p className="m-0 text-sm opacity-75">In basket: {count}</p>
    </div>
  );
}

export function ButtonIconDemo() {
  return (
    <div className="flex gap-3">
      <Button aria-label="Delete list" icon={<Trash2 aria-hidden="true" />} />
      <Button icon={<Download aria-hidden="true" />}>Download</Button>
    </div>
  );
}

export function ButtonPendingDemo() {
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);
    await save();
    setIsSaving(false);
  }

  return (
    <Button pending={isSaving} pendingLabel="Saving changes" onClick={handleSave}>
      Save changes
    </Button>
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

export function ButtonToggleDemo() {
  const [isLiked, setIsLiked] = useState(false);

  return (
    <Button
      aria-label="Like"
      icon={<Heart aria-hidden="true" />}
      pressedIcon={<Heart aria-hidden="true" fill="currentColor" />}
      pressed={isLiked}
      onPressedChange={setIsLiked}
      count={isLiked ? 13 : 12}
      countLabel="likes"
    />
  );
}

export function ButtonGroupDemo() {
  return (
    <ButtonGroup type="single" aria-label="Text alignment" defaultValue="left">
      <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
      <ButtonGroup.Item value="right">Right</ButtonGroup.Item>
    </ButtonGroup>
  );
}
