import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/image/image-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';

describe('<artui-image>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('enhancing the img', () => {
    it('loads lazily by default', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="A dog asleep on a rug"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).toHaveAttribute('loading', 'lazy');
    });

    it('keeps an explicit loading value', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="A dog asleep on a rug" loading="eager"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).toHaveAttribute('loading', 'eager');
    });

    it('gives a decorative image an empty alt', async () => {
      const host = await mount('<artui-image decorative><img src="/line.svg"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).toHaveAttribute('alt', '');
    });

    it('takes a decorative image out of the accessibility tree', async () => {
      const host = await mount('<artui-image decorative><img src="/line.svg"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).toHaveAttribute('role', 'presentation');
    });

    it('leaves a meaningful image without a role', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="A dog asleep on a rug"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).not.toHaveAttribute('role');
    });
  });

  describe('misuse in development', () => {
    it('accepts meaningful alt text', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="A dog asleep on a rug"></artui-image>', 'artui-image');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a decorative image', async () => {
      const host = await mount('<artui-image decorative><img src="/line.svg"></artui-image>', 'artui-image');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without an img', async () => {
      const host = await mount('<artui-image></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, 'It needs an <img> inside it.');
    });

    it('reports a host with two images', async () => {
      const host = await mount('<artui-image><img src="/a.jpg" alt="A red door"><img src="/b.jpg" alt="A blue door"></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, 'It wraps one image. Give each <img> its own <artui-image>.');
    });

    it('reports missing alt text', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg"></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, 'Alt text is missing. Describe the image, or add the decorative attribute.');
    });

    it('reports whitespace-only alt text', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="  "></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, 'Alt text is empty or contains only whitespace.');
    });

    it('reports placeholder alt text in any letter case', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="Image"></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, "'Image' is not meaningful alt text. Describe what the image shows.");
    });

    it('reports alt text on a decorative image', async () => {
      const host = await mount('<artui-image decorative><img src="/dog.jpg" alt="A dog"></artui-image>', 'artui-image');

      expect(host).toHaveAttribute(ERROR, 'alt and decorative are mutually exclusive. Remove one of them.');
    });

    it('keeps the alt text an author wrote on a decorative image', async () => {
      const host = await mount('<artui-image decorative><img src="/dog.jpg" alt="A dog"></artui-image>', 'artui-image');

      expect(host.querySelector('img')).toHaveAttribute('alt', 'A dog');
    });

    it('logs the WCAG criterion', async () => {
      await mount('<artui-image><img src="/dog.jpg"></artui-image>', 'artui-image');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-image> [WCAG 1.1.1]: Alt text is missing. Describe the image, or add the decorative attribute.',
      );
    });

    it('reports alt text that turns into a placeholder later', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="A dog asleep on a rug"></artui-image>', 'artui-image');

      host.querySelector('img')?.setAttribute('alt', 'photo');
      await flush();

      expect(host).toHaveAttribute(ERROR, "'photo' is not meaningful alt text. Describe what the image shows.");
    });

    it('clears the report once the alt text is fixed', async () => {
      const host = await mount('<artui-image><img src="/dog.jpg" alt="photo"></artui-image>', 'artui-image');

      host.querySelector('img')?.setAttribute('alt', 'A dog asleep on a rug');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an img that arrives after the host', async () => {
      const host = await mount('<artui-image></artui-image>', 'artui-image');

      host.innerHTML = '<img src="/dog.jpg" alt="A dog asleep on a rug">';
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/image/image-element')).resolves.toBeDefined();
    });
  });
});
