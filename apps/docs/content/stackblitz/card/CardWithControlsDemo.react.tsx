import { useState } from 'react';

import { Card } from '@/components/ui/react/card';

export function ProjectCard() {
  const [message, setMessage] = useState('');

  async function copyTitle() {
    await navigator.clipboard.writeText('Solid notes');
    setMessage('Title copied');
  }

  return (
    <>
      <Card>
        <h3>
          <Card.Link href="/work/solid-notes">Solid notes</Card.Link>
        </h3>
        <p>A notes app that keeps your data in your own pod.</p>
        <p>
          Made with <a href="https://solidproject.org">the Solid community</a>
        </p>
        <button type="button" onClick={copyTitle}>Copy title</button>
      </Card>
      <p role="status">{message}</p>
    </>
  );
}
