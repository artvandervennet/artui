import { useState } from 'react';

import { Nav } from '@/components/ui/react/nav';

export function NavExample() {
  const [status, setStatus] = useState('');

  return (
    <>
      <SiteNav onLogOut={() => setStatus('Logged out.')} />
      <output>{status}</output>
    </>
  );
}

export function SiteNav({ onLogOut }: { onLogOut: () => void }) {
  return (
    <Nav aria-label="Main">
      <Nav.Toggle />
      <Nav.Links>
        <Nav.Item><a href="/" aria-current="page">Home</a></Nav.Item>
        <Nav.Item><a href="/work">Work</a></Nav.Item>
        <Nav.Item><a href="/about">About</a></Nav.Item>
        <Nav.Item fold><button type="button" onClick={onLogOut}>Log out</button></Nav.Item>
      </Nav.Links>
    </Nav>
  );
}
