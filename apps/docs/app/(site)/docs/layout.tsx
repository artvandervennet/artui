import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import { Rss } from 'lucide-react';
import type { ReactNode } from 'react';

import { FrameworkSelect } from '@/components/framework-select';
import { PreviewToasts } from '@/components/preview/preview-toasts';
import { SidebarSeparator } from '@/components/sidebar-separator';
import { RELEASES_FEED_PATH } from '@/lib/feed';
import { GITHUB_URL } from '@/lib/site';
import { source } from '@/lib/source';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      sidebar={{ components: { Separator: SidebarSeparator } }}
      // Notebook layout with mode 'top': a bar across the top at every width, so the framework
      // menu in nav.children stays in view even with the sidebar collapsed.
      nav={{
        title: <span className="wordmark">Artui</span>,
        url: '/',
        mode: 'top',
        // The key: the bar puts nav.children in a list, and without one React logs a missing-key
        // error in development for an element that comes from a server component.
        children: <FrameworkSelect key="framework" />,
      }}
      links={[
        {
          type: 'icon',
          url: RELEASES_FEED_PATH,
          text: 'Releases (RSS)',
          label: 'Releases (RSS)',
          icon: <Rss aria-hidden="true" />,
          external: true,
        },
        {
          type: 'icon',
          url: GITHUB_URL,
          text: 'GitHub',
          label: 'GitHub',
          icon: <GitHubIcon />,
          external: true,
        },
      ]}
    >
      {children}
      <PreviewToasts />
    </DocsLayout>
  );
}

// Not Fumadocs' `githubUrl`: its icon is an <svg role="img"> without a name, which a checker
// reports as an image with no text alternative. The link is named by `label`, so the icon is
// decoration.
function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}
