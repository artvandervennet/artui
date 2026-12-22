'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { FRAMEWORK_LABELS, getFramework, getServerFramework, isFramework } from '@/lib/framework';
import { buildProject } from '@/lib/stackblitz/build-project';
import { getRefusal } from '@/lib/stackblitz/can-run';
import { indexRegistry, type KnownNames } from '@/lib/stackblitz/collect-components';
import {
  isRunnableFramework,
  type Registry,
  type RunnableFramework,
  type SampleBlock,
  selectBlocks,
} from '@/lib/stackblitz/sample';

interface Runnable {
  slug: string;
  framework: RunnableFramework;
  block: SampleBlock;
}

let registryRequest: Promise<Registry> | undefined;

export function OpenInStackblitzButton({ title, known }: { title: string; known: KnownNames }) {
  const ref = useRef<HTMLDivElement>(null);
  const framework = useSyncExternalStore(
    subscribeToFrameworkAttribute,
    getFramework,
    getServerFramework,
  );
  const [runnable, setRunnable] = useState<Runnable | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const example = ref.current?.closest('figure');
    const slug = window.location.pathname.match(/\/docs\/components\/([\w-]+)/)?.[1];
    const blocks = example ? readBlocks(example) : [];
    setStatus('');
    if (!slug || !isRunnableFramework(framework) || getRefusal(framework, blocks, known)) {
      setRunnable(null);
      return;
    }
    const [block] = selectBlocks(blocks, framework);
    setRunnable(block ? { slug, framework, block } : null);
  }, [framework, known]);

  async function handleClick() {
    if (!runnable || isOpening) return;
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
      const index = indexRegistry(registry);
      const { files, openFile } = buildProject({ registry, index, ...runnable });
      const component =
        registry.components.find((item) =>
          item.fileContents.some((file) => file.path.startsWith(`components/${runnable.slug}/`)),
        )?.name ?? runnable.slug;
      sdk.openProject(
        {
          title: `artui: ${component} – ${title}`,
          description: `The "${title}" example from the artui docs, in ${FRAMEWORK_LABELS[runnable.framework]}.`,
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

  return (
    <div
      ref={ref}
      className="flex items-center justify-end gap-3 border-t border-fd-border px-3 py-2 empty:hidden"
    >
      {runnable ? (
        <>
          <span role="status" className="text-xs text-fd-muted-foreground">
            {status}
          </span>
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
        </>
      ) : null}
    </div>
  );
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
  fetchRegistry().catch(() => {
    // The click reports the failure, and fetches again.
  });
  import('@stackblitz/sdk').catch(() => {
    // The click imports it again and reports the failure.
  });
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
