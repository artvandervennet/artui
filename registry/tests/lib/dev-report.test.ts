import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isDev, reportProblem, reportWarning } from '../../lib/dev-report';

const PROBLEM = { wcag: '1.1.1', message: 'Alt text is missing.' };

describe('dev-report', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let element: HTMLElement;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    element = document.createElement('artui-probe');
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    document.head.innerHTML = '';
  });

  it('marks the element with the message', () => {
    reportProblem(element, PROBLEM);

    expect(element).toHaveAttribute('data-artui-error', 'Alt text is missing.');
  });

  it('logs the tag, the WCAG criterion and the message', () => {
    reportProblem(element, PROBLEM);

    expect(errorSpy).toHaveBeenCalledWith('[artui] <artui-probe> [WCAG 1.1.1]: Alt text is missing.');
  });

  it('logs an unchanged problem once', () => {
    reportProblem(element, PROBLEM);
    reportProblem(element, PROBLEM);

    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('clears the mark when the problem is gone', () => {
    reportProblem(element, PROBLEM);
    reportProblem(element, null);

    expect(element).not.toHaveAttribute('data-artui-error');
  });

  it('stays silent in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production');

    reportProblem(element, PROBLEM);

    expect(element).not.toHaveAttribute('data-artui-error');
  });

  it('is on in a production build when ARTUI_DEV is true', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('ARTUI_DEV', true);

    expect(isDev()).toBe(true);
  });

  it('is on in a production build when the page has the artui-dev meta tag', () => {
    vi.stubEnv('NODE_ENV', 'production');
    document.head.innerHTML = '<meta name="artui-dev">';

    expect(isDev()).toBe(true);
  });

  describe('reportWarning', () => {
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('logs the tag, the WCAG criterion and the message as a warning', () => {
      reportWarning(element, PROBLEM);

      expect(warnSpy).toHaveBeenCalledWith('[artui] <artui-probe> [WCAG 1.1.1]: Alt text is missing.');
    });

    it('does not mark the element as misused', () => {
      reportWarning(element, PROBLEM);

      expect(element).not.toHaveAttribute('data-artui-error');
    });

    it('logs an unchanged warning once', () => {
      reportWarning(element, PROBLEM);
      reportWarning(element, PROBLEM);

      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('logs the warning again after it was cleared', () => {
      reportWarning(element, PROBLEM);
      reportWarning(element, null);
      reportWarning(element, PROBLEM);

      expect(warnSpy).toHaveBeenCalledTimes(2);
    });

    it('stays silent in production', () => {
      vi.stubEnv('NODE_ENV', 'production');

      reportWarning(element, PROBLEM);

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});
