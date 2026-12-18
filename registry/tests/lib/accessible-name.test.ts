import { afterEach, describe, expect, it } from 'vitest';

import { getAccessibleName, getNameElements, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';

function render<T extends Element>(markup: string, selector: string): T {
  document.body.innerHTML = markup;
  return document.querySelector(selector) as T;
}

describe('accessible-name', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('isPlaceholderText', () => {
    it('accepts a real name', () => {
      expect(isPlaceholderText('Save changes')).toBe(false);
    });

    it('rejects a placeholder word', () => {
      expect(isPlaceholderText(' Icon ')).toBe(true);
    });
  });

  describe('getNameProblem', () => {
    it('accepts a button named by its text', () => {
      const button = render('<button>Save</button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text' })).toBeNull();
    });

    it('accepts a link named by the alt text of its image', () => {
      const link = render('<a href="/"><img src="logo.png" alt="Home"></a>', 'a');

      expect(getNameProblem(link, { subject: 'The link', source: 'text' })).toBeNull();
    });

    it('reports a link whose only content is an image with empty alt text', () => {
      const link = render('<a href="/"><img src="logo.png" alt=""></a>', 'a');

      expect(getNameProblem(link, { subject: 'The link', source: 'text' })).not.toBeNull();
    });

    it('asks a text element for text or an aria attribute', () => {
      const button = render('<button></button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text' })).toEqual({
        wcag: '4.1.2',
        message: 'The button has no accessible name. Add text, aria-label or aria-labelledby.',
      });
    });

    it('asks a form control for a label', () => {
      const input = render('<input type="range">', 'input');

      expect(getNameProblem(input, { subject: 'The input', source: 'label' })?.message).toBe(
        'The input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('asks an element without a text source for an aria attribute', () => {
      const dialog = render('<dialog></dialog>', 'dialog');

      expect(getNameProblem(dialog, { subject: 'The dialog' })?.message).toBe(
        'The dialog has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('ignores text inside aria-hidden="true"', () => {
      const button = render('<button><span aria-hidden="true">×</span></button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text' })?.message).toBe(
        'The button has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('reports an aria-labelledby that points nowhere', () => {
      const button = render('<button aria-labelledby="missing"></button>', 'button');

      expect(getNameProblem(button, { subject: 'The button' })?.message).toBe(
        'The button has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it('reports placeholder text as a placeholder', () => {
      const button = render('<button>Icon</button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text' })?.message).toBe(
        'The button is named "Icon" by its text, which says nothing. Write a name that says what it is for.',
      );
    });

    it('reports a placeholder aria-label as a placeholder', () => {
      const input = render('<input aria-label="image">', 'input');

      expect(getNameProblem(input, { subject: 'The input', source: 'label' })?.message).toBe(
        'The input is named "image" by its aria-label, which says nothing. Write a name that says what it is for.',
      );
    });

    it('accepts text next to aria-label unless conflicts are rejected', () => {
      const button = render('<button aria-label="Account menu">Account</button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text' })).toBeNull();
    });

    it('rejects text next to aria-label when asked', () => {
      const button = render('<button aria-label="Account menu">Account</button>', 'button');

      expect(getNameProblem(button, { subject: 'The button', source: 'text', shouldRejectConflicts: true })).toEqual({
        wcag: '2.5.3',
        message: 'The button has both text and aria-label. Keep one: aria-label replaces the visible text for screen readers.',
      });
    });

    it('rejects a label next to aria-label when asked', () => {
      const input = render('<label for="x">Country</label><input id="x" aria-label="Pick one">', 'input');

      expect(getNameProblem(input, { subject: 'The input', source: 'label', shouldRejectConflicts: true })?.message).toBe(
        'The input has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.',
      );
    });

    it('rejects aria-label next to aria-labelledby when asked', () => {
      const input = render('<span id="l">Country</span><input aria-label="Country" aria-labelledby="l">', 'input');

      expect(getNameProblem(input, { subject: 'The input', shouldRejectConflicts: true })?.message).toBe(
        'The input has both aria-label and aria-labelledby. Keep one of them.',
      );
    });

    it('accepts aria-labelledby that points at the visible label', () => {
      const input = render(
        '<label id="l" for="x">Price</label><span id="u">in euro</span><input id="x" aria-labelledby="l u">',
        'input',
      );

      expect(getNameProblem(input, { subject: 'The input', source: 'label', shouldRejectConflicts: true })).toBeNull();
    });
  });

  describe('getAccessibleName', () => {
    it('joins the aria-labelledby targets in order', () => {
      const input = render('<span id="a">Price</span><span id="b">in euro</span><input aria-labelledby="b a">', 'input');

      expect(getAccessibleName(input, 'label')).toBe('in euro Price');
    });

    it('prefers aria-label over a label', () => {
      const input = render('<label for="x">Country</label><input id="x" aria-label="Land">', 'input');

      expect(getAccessibleName(input, 'label')).toBe('Land');
    });

    it('leaves the options out of a label wrapped around a select', () => {
      const select = render('<label>Country <select><option>Belgium</option></select></label>', 'select');

      expect(getAccessibleName(select, 'label')).toBe('Country');
    });

    it('collapses whitespace', () => {
      const button = render('<button>  Save \n changes </button>', 'button');

      expect(getAccessibleName(button, 'text')).toBe('Save changes');
    });
  });

  describe('getNameElements', () => {
    it('returns the labels of a form control', () => {
      const input = render('<label for="x">Country</label><input id="x">', 'input');

      expect(getNameElements(input, 'label')).toEqual([document.querySelector('label')]);
    });

    it('returns nothing when aria-label names the element', () => {
      const input = render('<label for="x">Country</label><input id="x" aria-label="Land">', 'input');

      expect(getNameElements(input, 'label')).toEqual([]);
    });
  });
});
