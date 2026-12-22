'use client';

import { useRef, useState, useSyncExternalStore } from 'react';

import { FRAMEWORK_LABELS, getFramework, getServerFramework, isFramework } from '@/lib/framework';
import { buildProject } from '@/lib/stackblitz/build-project';
import { indexRegistry } from '@/lib/stackblitz/collect-components';
import type { FullSources } from '@/lib/stackblitz/full-source';
import { pickSource, type Registry, type SampleBlock } from '@/lib/stackblitz/sample';

let registryRequest: Promise<Registry> | undefined;
const fullSourceRequests = new Map<string, Promise<FullSources>>();

/**
 * Opens an example in StackBlitz, in the framework the reader picked. Every example has the
 * button: scripts/check-stackblitz.mjs fails when one of them would open a project that does not
 * run. `demo` names the example's complete files (content/stackblitz), which stand in for the
 * fragment on the page where that fragment cannot run alone.
 */
export function OpenInStackblitzButton({ title, demo }: { title: string; demo: string }) {
  const ref = useRef<HTMLDivElement>(null);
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
    if (!slug || !example || isOpening) return;
    setIsOpening(true);
    setStatus('');
    try {
      const [registry, fullSources, { default: sdk }] = await Promise.all([
        fetchRegistry(),
        fetchFullSources(slug),
        import('@stackblitz/sdk'),
      ]);
      // A browser opens a new tab only shortly after a press. If loading took longer than that,
      // opening now would be blocked without a word: the files are cached, so a second press opens.
      if (!navigator.userActivation.isActive) {
        setStatus('Ready. Press again to open StackBlitz.');
        return;
      }
      const block = pickSource(readBlocks(example), framework, fullSources[demo]?.[framework]);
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

  return (
    <div
      ref={ref}
      className="flex items-center justify-end gap-3 border-t border-fd-border px-3 py-2"
    >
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
    </div>
  );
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
  const slug = getSlug();
  const ignore = () => {
    // The click fetches again and reports the failure.
  };
  fetchRegistry().catch(ignore);
  if (slug) fetchFullSources(slug).catch(ignore);
  import('@stackblitz/sdk').catch(ignore);
}

function fetchFullSources(slug: string): Promise<FullSources> {
  let request = fullSourceRequests.get(slug);
  if (!request) {
    request = fetch(`/stackblitz/${slug}`).then((response) => {
      if (!response.ok) throw new Error(`the example files answered ${response.status}`);
      return response.json() as Promise<FullSources>;
    });
    request.catch(() => fullSourceRequests.delete(slug));
    fullSourceRequests.set(slug, request);
  }
  return request;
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
