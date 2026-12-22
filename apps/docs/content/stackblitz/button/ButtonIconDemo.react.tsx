import { useState } from 'react';

import { Button } from '@/components/ui/react/button';

function TrashIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

export function ListActions() {
  const [message, setMessage] = useState('');

  function deleteList() {
    setMessage('List deleted');
  }

  function download() {
    setMessage('Download started');
  }

  return (
    <>
      <Button aria-label="Delete list" icon={<TrashIcon />} onClick={deleteList} />
      <Button icon={<DownloadIcon />} onClick={download}>Download</Button>
      <p role="status">{message}</p>
    </>
  );
}
