import { afterEach, describe, expect, it, vi } from 'vitest';

import { cloneTemplate, createElement, dispatchInputAndChange, getTokenList, setText } from '../../lib/dom';

describe('dom', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('getTokenList', () => {
    it('splits on any run of whitespace', () => {
      const element = document.createElement('div');
      element.setAttribute('aria-labelledby', ' a  b\tc ');

      expect(getTokenList(element, 'aria-labelledby')).toEqual(['a', 'b', 'c']);
    });

    it('returns an empty list for a missing attribute', () => {
      const element = document.createElement('div');

      expect(getTokenList(element, 'aria-labelledby')).toEqual([]);
    });
  });

  describe('setText', () => {
    it('writes new text', () => {
      const element = document.createElement('p');

      setText(element, 'Saved');

      expect(element).toHaveTextContent('Saved');
    });

    it('leaves the text node alone when the text is unchanged', () => {
      const element = document.createElement('p');
      element.textContent = 'Saved';
      const node = element.firstChild;

      setText(element, 'Saved');

      expect(element.firstChild).toBe(node);
    });
  });

  describe('createElement', () => {
    it('sets the attributes', () => {
      const button = createElement('button', { type: 'button', 'aria-label': 'Close' });

      expect(button).toHaveAttribute('aria-label', 'Close');
    });

    it('sets the text', () => {
      const button = createElement('button', {}, 'Close');

      expect(button).toHaveTextContent('Close');
    });
  });

  describe('cloneTemplate', () => {
    it('parses svg markup into svg elements', () => {
      const fragment = cloneTemplate('<svg aria-hidden="true"><path d="M0 0"></path></svg>');

      expect(fragment.firstElementChild?.namespaceURI).toBe('http://www.w3.org/2000/svg');
    });

    it('returns a new copy on every call', () => {
      const markup = '<span>icon</span>';

      expect(cloneTemplate(markup).firstChild).not.toBe(cloneTemplate(markup).firstChild);
    });
  });

  describe('dispatchInputAndChange', () => {
    it('fires input before change', () => {
      const input = document.createElement('input');
      const types: string[] = [];
      input.addEventListener('input', (event) => types.push(event.type));
      input.addEventListener('change', (event) => types.push(event.type));

      dispatchInputAndChange(input);

      expect(types).toEqual(['input', 'change']);
    });

    it('lets change bubble to an ancestor', () => {
      const form = document.createElement('form');
      const input = document.createElement('input');
      form.append(input);
      const handleChange = vi.fn();
      form.addEventListener('change', handleChange);

      dispatchInputAndChange(input);

      expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ type: 'change', target: input }));
    });
  });
});
