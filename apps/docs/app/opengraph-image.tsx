import { ImageResponse } from 'next/og';

import { SITE_IMAGE_ALT } from '@/lib/site';

export const alt = SITE_IMAGE_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// The card a link to the site unfolds into on social media and in chat apps. The colours are
// the landing hero's.
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        padding: 80,
        background: '#005a5e',
        color: '#f1f8f8',
      }}
    >
      <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: -4 }}>Artui</div>
      <div style={{ display: 'flex', marginTop: 8, fontSize: 60 }}>
        Inaccessibility is a
        <span style={{ marginLeft: 16, borderBottom: '8px solid #eccf96' }}>compile error</span>.
      </div>
      <div style={{ marginTop: 56, fontSize: 28, color: '#c5e3e3' }}>
        Accessible custom elements for HTML, React, Vue, Svelte and Angular
      </div>
    </div>,
    size,
  );
}
