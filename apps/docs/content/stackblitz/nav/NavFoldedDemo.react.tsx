import { useState } from 'react';

import { Nav } from '@/components/ui/react/nav';

const FOLD_ALWAYS = `
  artui-nav > nav > button[command="--toggle"] {
    display: inline-flex;
  }
`;

export function FoldedNav() {
  const [status, setStatus] = useState('');

  return (
    <>
      <style>{FOLD_ALWAYS}</style>
      <Nav aria-label="Main" onOpenChange={(open) => setStatus(open ? 'Menu open.' : 'Menu closed.')}>
        <Nav.Toggle />
        <Nav.Links>
          <Nav.Item><a href="/" aria-current="page">Home</a></Nav.Item>
          <Nav.Item><a href="/work">Work</a></Nav.Item>
          <Nav.Item><a href="/about">About</a></Nav.Item>
          <Nav.Item fold>
            <button type="button" onClick={() => setStatus('Logged out.')}>Log out</button>
          </Nav.Item>
        </Nav.Links>
      </Nav>
      <output>{status}</output>
    </>
  );
}
