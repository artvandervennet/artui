'use client';

import { Zap } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';

import {
  FRAMEWORK_LABELS,
  type Framework,
  getFramework,
  getServerFramework,
  isFramework,
} from '@/lib/framework';
import { buildProject } from '@/lib/stackblitz/build-project';
import { indexRegistry } from '@/lib/stackblitz/collect-components';
import {
  pickSource,
  type Registry,
  type SampleBlock,
  usesPlainElements,
} from '@/lib/stackblitz/sample';

let registryRequest: Promise<Registry> | undefined;

interface OpenInStackblitzButtonProps {
  title: string;
  /** A playground: the code it shows now, per framework. An example's code is read from the page. */
  code?: Partial<Record<Framework, string>>;
  /** In an example's toolbar: the icon alone, with the status before it. */
  iconOnly?: boolean;
}

/**
 * Opens an example or a playground's code in StackBlitz, in the framework the reader picked.
 * Every example has the button: scripts/check-stackblitz.mjs fails when one of them would open a
 * project that does not run.
 */
export function OpenInStackblitzButton({ title, code, iconOnly }: OpenInStackblitzButtonProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const framework = useSyncExternalStore(
    subscribeToFrameworkAttribute,
    getFramework,
    getServerFramework,
  );
  const [isOpening, setIsOpening] = useState(false);
  const [status, setStatus] = useState('');

  async function handleClick() {
    const slug = getSlug();
    const example = ref.current?.closest('figure');
    if (!slug || isOpening) return;
    setIsOpening(true);
    setStatus('');
    try {
      const [registry, { default: sdk }] = await Promise.all([
        fetchRegistry(),
        import('@stackblitz/sdk'),
      ]);
      // A browser opens a new tab only shortly after a press. If loading took longer than that,
      // opening now would be blocked without a word: the files are cached, so a second press opens.
      if (!navigator.userActivation.isActive) {
        setStatus('Ready. Press again to open StackBlitz.');
        return;
      }
      const block = code
        ? pickPlaygroundCode(code, framework)
        : example && pickSource(readBlocks(example), framework);
      if (!block) throw new Error(`this example has no ${FRAMEWORK_LABELS[framework]} code`);
      const index = indexRegistry(registry);
      const { files, openFile } = buildProject({ registry, index, slug, framework, block });
      const component =
        registry.components.find((item) =>
          item.fileContents.some((file) => file.path.startsWith(`components/${slug}/`)),
        )?.name ?? slug;
      sdk.openProject(
        {
          title: `artui: ${component} – ${title}`,
          description: `The "${title}" example from the artui docs, in ${FRAMEWORK_LABELS[framework]}.`,
          template: 'node',
          files,
        },
        { newWindow: true, openFile },
      );
    } catch (error) {
      setStatus(
        `Could not open StackBlitz: ${error instanceof Error ? error.message : 'unknown error'}.`,
      );
    } finally {
      setIsOpening(false);
    }
  }

  const statusLine = (
    <span ref={ref} role="status" className="text-xs text-fd-muted-foreground">
      {status}
    </span>
  );

  if (iconOnly) {
    return (
      <>
        {statusLine}
        <button
          type="button"
          onClick={handleClick}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          aria-busy={isOpening}
          className="example-icon-button"
        >
          <Zap aria-hidden="true" />
          <span className="sr-only">Open in StackBlitz: {title}</span>
        </button>
      </>
    );
  }

  return (
    <div className="flex items-center justify-end gap-3 border-t border-fd-border px-3 py-2">
      {statusLine}
      <button
        type="button"
        onClick={handleClick}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        aria-busy={isOpening}
        className="inline-flex min-h-6 items-center gap-1.5 rounded-md border border-fd-border bg-fd-card px-2.5 py-0.5 text-xs font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring pointer-coarse:min-h-11"
      >
        <span aria-hidden="true">↗</span>
        {isOpening ? 'Opening…' : 'Open in StackBlitz'}
        <span className="sr-only">: {title}</span>
      </button>
    </div>
  );
}

function pickPlaygroundCode(
  code: Partial<Record<Framework, string>>,
  framework: Framework,
): SampleBlock | null {
  const own = code[framework];
  if (own !== undefined) return { code: own, frameworks: [framework] };
  return usesPlainElements(framework) && code.html !== undefined
    ? { code: code.html, frameworks: ['html', framework] }
    : null;
}

function getSlug(): string | undefined {
  return window.location.pathname.match(/\/docs\/components\/([\w-]+)/)?.[1];
}

function subscribeToFrameworkAttribute(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-framework'] });
  return () => observer.disconnect();
}

/**
 * The code blocks of this example, with the frameworks they were written for. Every variant is in
 * the page and CSS hides the others; `selectBlocks` picks by variant rather than by what is
 * visible, because a whole panel can be hidden while the reader is on another page tab.
 */
function readBlocks(example: Element): SampleBlock[] {
  return Array.from(example.querySelectorAll('.example-code pre')).map((pre) => {
    const variant = pre.closest('[data-framework-variant]')?.getAttribute('data-framework-variant');
    const title = pre.closest('figure')?.querySelector('figcaption')?.textContent?.trim();
    return {
      code: (pre.textContent ?? '').replace(/\n$/, ''),
      title: title || undefined,
      frameworks: variant ? variant.split(/\s+/).filter(isFramework) : null,
    };
  });
}

// Started when the pointer or focus reaches the button, so the click rarely waits: the browser
// lets the new tab open only shortly after the click.
function prefetch(): void {
  const ignore = () => {
    // The click fetches again and reports the failure.
  };
  fetchRegistry().catch(ignore);
  import('@stackblitz/sdk').catch(ignore);
}

function fetchRegistry(): Promise<Registry> {
  registryRequest ??= fetch('/registry.json').then((response) => {
    if (!response.ok) throw new Error(`the registry answered ${response.status}`);
    return response.json() as Promise<Registry>;
  });
  registryRequest.catch(() => {
    registryRequest = undefined;
  });
  return registryRequest;
}
