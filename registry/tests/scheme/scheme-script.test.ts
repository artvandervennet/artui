import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getSchemeScript, SCHEME_SCRIPT } from '../../components/scheme/scheme-script';
import { resetPage, useJsdomStorage } from './scheme-helpers';

// The script is meant for an inline <script>; jsdom runs no inline scripts, so run its text.
function run(script: string): void {
  new Function(script)();
}

function getMeta(): HTMLMetaElement {
  return document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement;
}

describe('scheme head script', () => {
  beforeEach(() => {
    useJsdomStorage();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
  });

  afterEach(() => {
    resetPage();
  });

  it('applies the remembered scheme to <html>', () => {
    localStorage.setItem('artui-scheme', 'dark');

    run(SCHEME_SCRIPT);

    expect(document.documentElement).toHaveAttribute('data-scheme', 'dark');
  });

  it('pins the color-scheme meta to the remembered scheme', () => {
    localStorage.setItem('artui-scheme', 'light');

    run(SCHEME_SCRIPT);

    expect(getMeta()).toHaveAttribute('content', 'light');
  });

  it('sets the meta to both schemes for auto', () => {
    document.head.innerHTML = '<meta name="color-scheme" content="dark">';
    localStorage.setItem('artui-scheme', 'auto');

    run(SCHEME_SCRIPT);

    expect(getMeta()).toHaveAttribute('content', 'light dark');
  });

  it('leaves <html> alone when nothing is remembered', () => {
    document.documentElement.setAttribute('data-scheme', 'light');

    run(SCHEME_SCRIPT);

    expect(document.documentElement).toHaveAttribute('data-scheme', 'light');
  });

  it('ignores a remembered value that is not a scheme', () => {
    localStorage.setItem('artui-scheme', 'sepia');

    run(SCHEME_SCRIPT);

    expect(document.documentElement).not.toHaveAttribute('data-scheme');
  });

  it('works on a page without a color-scheme meta', () => {
    document.head.innerHTML = '';
    localStorage.setItem('artui-scheme', 'dark');

    run(SCHEME_SCRIPT);

    expect(document.documentElement).toHaveAttribute('data-scheme', 'dark');
  });

  it('reads the storage key it was made with', () => {
    localStorage.setItem('site-scheme', 'dark');

    run(getSchemeScript({ storageKey: 'site-scheme' }));

    expect(document.documentElement).toHaveAttribute('data-scheme', 'dark');
  });

  it('writes the attribute it was made with', () => {
    localStorage.setItem('artui-scheme', 'dark');

    run(getSchemeScript({ attribute: 'data-mode' }));

    expect(document.documentElement).toHaveAttribute('data-mode', 'dark');
  });

  it('cannot be broken out of an inline <script> by its parameters', () => {
    const script = getSchemeScript({ storageKey: '</script><script>alert(1)</script>' });

    expect(script).not.toContain('</script>');
  });
});
