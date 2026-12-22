import { useState } from 'react';

import { Nav } from '@/components/ui/react/nav';

const SECTIONS = [
  { id: 'principles', title: 'Principles' },
  { id: 'pigments', title: 'Pigments' },
  { id: 'brushes', title: 'Brushes' },
];

export function SectionNav() {
  const [current, setCurrent] = useState('');

  return (
    <>
      <div style={{ position: 'sticky', top: 0, background: 'Canvas' }}>
        <Nav aria-label="On this page" spy onCurrentChange={(link) => setCurrent(link?.hash ?? '')}>
          <Nav.Links>
            <Nav.Item><a href="#principles">Principles</a></Nav.Item>
            <Nav.Item><a href="#pigments">Pigments</a></Nav.Item>
            <Nav.Item><a href="#brushes">Brushes</a></Nav.Item>
          </Nav.Links>
        </Nav>
        <output>{current ? `Current section: ${current}` : ''}</output>
      </div>
      {SECTIONS.map((section) => (
        <section key={section.id} id={section.id} style={{ minHeight: '80vh', scrollMarginTop: '6rem' }}>
          <h2>{section.title}</h2>
          <p>Scroll the page: the link to this section becomes current as it crosses the top quarter of the window.</p>
        </section>
      ))}
    </>
  );
}
