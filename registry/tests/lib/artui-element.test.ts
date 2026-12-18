import { afterEach, describe, expect, it } from 'vitest';

import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import { flush, mount } from '../helpers';

class TextMirrorElement extends ArtuiElement {
  protected sync(): void {
    setAttribute(this, 'data-text', this.textContent ?? '');
  }
}

defineElement('artui-text-mirror', TextMirrorElement);

describe('ArtuiElement', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('syncs when the text inside a child changes', async () => {
    const host = await mount('<artui-text-mirror><span>Before</span></artui-text-mirror>', 'artui-text-mirror');
    const text = host.querySelector('span')?.firstChild as Text;

    text.data = 'After';
    await flush();

    expect(host).toHaveAttribute('data-text', 'After');
  });
});
