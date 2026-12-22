import { useState } from 'react';

import { Button } from '@/components/ui/react/button';

let saveCount = 0;

// Stands in for a request to your server. Every second save fails, to show the rollback.
function save(pressed: boolean): Promise<void> {
  saveCount += 1;
  const isFailing = saveCount % 2 === 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (isFailing) reject(new Error(`Could not save pressed: ${pressed}`));
      else resolve();
    }, 1000);
  });
}

function HeartIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

function HeartSolidIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

export function LikeButton() {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(12);
  const [saving, setSaving] = useState(false);

  async function like(pressed: boolean) {
    setLiked(pressed);
    setLikes((count) => count + (pressed ? 1 : -1));
    setSaving(true);
    try {
      await save(pressed);
    } catch {
      setLiked(!pressed);
      setLikes((count) => count + (pressed ? -1 : 1));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button
      aria-label="Like"
      icon={<HeartIcon />}
      pressedIcon={<HeartSolidIcon />}
      pressed={liked}
      onPressedChange={like}
      pending={saving}
      rollbackMessage="Like not saved"
      count={likes}
      countLabel="likes"
    />
  );
}
