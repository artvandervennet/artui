import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SkipLink } from '../../../components/skip-link/react/skip-link';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function Page(): ReactElement {
  return (
    <>
      <SkipLink href="#main" className="skip">
        Skip to main content
      </SkipLink>
      <main id="main">Content</main>
    </>
  );
}

describe('SkipLink (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    HTMLElement.prototype.checkVisibility = () => true;
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  it('renders a link to the target, named by its text', async () => {
    render(<Page />);
    await flush();

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
  });

  it('puts className on the link', async () => {
    render(<Page />);
    await flush();

    expect(screen.getByRole('link')).toHaveClass('skip');
  });

  it('renders a skip link the element accepts', async () => {
    render(<Page />);
    await flush();

    expect(document.querySelector('artui-skip-link')).not.toHaveAttribute('data-artui-error');
  });

  it('renders the link into the server HTML', () => {
    const html = renderToString(<Page />);

    expect(html).toBe(
      '<artui-skip-link><a href="#main" class="skip">Skip to main content</a></artui-skip-link><main id="main">Content</main>',
    );
  });

  it('hydrates the upgraded server HTML without a console error', async () => {
    await hydrate(<Page />);

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
