import { SkipLink } from '@/components/ui/react/skip-link';

export function App() {
  return (
    <Layout>
      <p>The main content starts here.</p>
    </Layout>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink href="#main">Skip to main content</SkipLink>
      <header>
        <nav aria-label="Site">
          <a href="#docs">Docs</a>
          <a href="#getting-started">Getting started</a>
          <a href="#principles">Principles</a>
          <a href="#faq">FAQ</a>
        </nav>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
