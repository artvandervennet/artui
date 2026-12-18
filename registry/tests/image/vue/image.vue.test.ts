import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';

import Image from '../../../components/image/vue/image.vue';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

describe('Image (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  it('renders the provided alt verbatim', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' }));

    expect(screen.getByAltText('A team photo from May 2026')).toBeInTheDocument();
  });

  it('puts the img inside an artui-image element', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' }));

    expect(screen.getByAltText('A team photo from May 2026').parentElement?.localName).toBe('artui-image');
  });

  // The same string as image.vue.server.test.ts, which renders the SSR build.
  it('renders the img into the server HTML', async () => {
    const html = await renderVueToString(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' }));

    expect(html).toBe('<artui-image><img src="/x.jpg" alt="A team photo from May 2026" loading="lazy"></artui-image>');
  });

  it('renders decorative images with an empty alt', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', decorative: true, 'data-testid': 'img' }));

    expect(screen.getByTestId('img')).toHaveAttribute('alt', '');
  });

  it('renders decorative images with role="presentation"', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', decorative: true, 'data-testid': 'img' }));

    expect(screen.getByTestId('img')).toHaveAttribute('role', 'presentation');
  });

  it('does not set role="presentation" on meaningful images', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'meaningful', 'data-testid': 'img' }));

    expect(screen.getByTestId('img')).not.toHaveAttribute('role');
  });

  it('passes other attributes to the img', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'meaningful', class: 'hero' }));

    expect(screen.getByAltText('meaningful')).toHaveClass('hero');
  });

  it('keeps a loading value it is given', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'meaningful', loading: 'eager' }));

    expect(screen.getByAltText('meaningful')).toHaveAttribute('loading', 'eager');
  });

  it('reports a placeholder alt that only shows up at runtime', async () => {
    const placeholder = 'image' as never;
    await mountVue(() => h(Image, { src: '/x.jpg', alt: placeholder }));

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-image> [WCAG 1.1.1]: 'image' is not meaningful alt text. Describe what the image shows.",
    );
  });

  it('does not report valid alt text', async () => {
    await mountVue(() => h(Image, { src: '/x.jpg', alt: 'Engineering team in the Ghent office' }));

    expect(errorSpy).not.toHaveBeenCalled();
  });

  // The config compiles the .vue files without `isCustomElement`, as a
  // consumer's would: a host tag Vue tried to resolve would warn here.
  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' }));

    expect(warnings).toEqual([]);
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' }));

    expect(warnings).toEqual([]);
  });

  it('hydrates a decorative image without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => h(Image, { src: '/x.jpg', decorative: true }));

    expect(warnings).toEqual([]);
  });
});
