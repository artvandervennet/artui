import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Image } from '../../../components/image/react/image';
import { flush, hydrate } from '../../helpers';

describe('Image', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  it('renders the provided alt verbatim', () => {
    render(<Image src="/x.jpg" alt="A team photo from May 2026" />);

    expect(screen.getByAltText('A team photo from May 2026')).toBeInTheDocument();
  });

  it('puts the img inside an artui-image element', () => {
    render(<Image src="/x.jpg" alt="A team photo from May 2026" />);

    expect(screen.getByAltText('A team photo from May 2026').parentElement?.localName).toBe('artui-image');
  });

  it('renders the img into the server HTML', () => {
    const html = renderToString(<Image src="/x.jpg" alt="A team photo from May 2026" />);

    expect(html).toBe('<artui-image><img src="/x.jpg" alt="A team photo from May 2026" loading="lazy"/></artui-image>');
  });

  it('renders decorative images with an empty alt', () => {
    render(<Image src="/x.jpg" decorative data-testid="img" />);

    expect(screen.getByTestId('img')).toHaveAttribute('alt', '');
  });

  it('renders decorative images with role="presentation"', () => {
    render(<Image src="/x.jpg" decorative data-testid="img" />);

    expect(screen.getByTestId('img')).toHaveAttribute('role', 'presentation');
  });

  it('does not set role="presentation" on meaningful images', () => {
    render(<Image src="/x.jpg" alt="meaningful" data-testid="img" />);

    expect(screen.getByTestId('img')).not.toHaveAttribute('role');
  });

  it('reports a placeholder alt that only shows up at runtime', async () => {
    const placeholder = 'image' as never;
    render(<Image src="/x.jpg" alt={placeholder} />);
    await flush();

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-image> [WCAG 1.1.1]: 'image' is not meaningful alt text. Describe what the image shows.",
    );
  });

  it('does not report valid alt text', async () => {
    render(<Image src="/x.jpg" alt="Engineering team in the Ghent office" />);
    await flush();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('hydrates server HTML without a recoverable error', async () => {
    const onRecoverableError = vi.fn();

    await hydrate(<Image src="/x.jpg" alt="A team photo from May 2026" />, { onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });
});
