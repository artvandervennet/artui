import { ThemeSwitch } from 'fumadocs-ui/layouts/shared/slots/theme-switch';
import Link from 'next/link';

import { LandingHeader } from '@/components/landing-header';
import { LandingSignature } from '@/components/landing-signature';
import { GITHUB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, toJsonLd } from '@/lib/site';

const JSON_LD = toJsonLd({
  '@type': 'SoftwareSourceCode',
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: SITE_URL,
  codeRepository: GITHUB_URL,
  programmingLanguage: 'TypeScript',
  license: 'https://opensource.org/license/mit',
});

/* The landing page, built on Gesso's page anatomy: a sticky header, then a stack of painted
   bands (hero, one section per topic, footer). The classes come from Gesso's layout.css and
   decor.css; the header's navigation and the buttons are Artui's own. See app/global.css. */
export default function HomePage() {
  return (
    <div className="landing">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: fixed structured data from lib/site.ts, escaped by toJsonLd */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      <LandingHeader
        actions={
          <>
            <span className="header-switch">
              <ThemeSwitch />
            </span>
            <Link className="button" data-size="s" href="/docs/getting-started">
              Docs
            </Link>
          </>
        }
      />

      <main>
        <div id="top" className="band hero" data-paint="deep">
          <div className="inner">
            {/* The site's name, and the wordmark: Gesso's paintHeader flies it up into its place
                as you scroll. */}
            <h1 data-wordmark="">Artui</h1>
            <p className="tagline">
              Inaccessibility is a{' '}
              <span className="stroke" data-pigment="stroke" data-animate="">
                compile&nbsp;error
              </span>
              .
            </p>
            <p className="lead">
              Accessible custom elements for HTML, React, Vue, Svelte and Angular, copied into your
              repo.
            </p>
            <div className="actions">
              <Link className="button" data-size="l" href="/docs/getting-started">
                Get started
              </Link>
              <Link
                className="button"
                data-size="l"
                data-variant="secondary"
                href="/docs/components"
              >
                Browse components
              </Link>
            </div>
          </div>
          <span className="drip band-drip" data-pigment="surface" />
        </div>

        <div className="band" data-paint="1">
          <div className="inner">
            <p className="statement">
              <a href="https://webaim.org/projects/million/" target="_blank" rel="noreferrer">
                WebAIM Million 2026
              </a>{' '}
              found WCAG violations on{' '}
              <span className="stroke" data-variant="highlight">
                95.9%
              </span>{' '}
              of the top one million homepages.
            </p>
          </div>
        </div>

        <section id="contract" className="band section" data-paint="2" aria-labelledby="contract-h">
          <div className="inner">
            <div className="section-head">
              <h2 id="contract-h" className="section-title">
                The contract
              </h2>
            </div>
            <div className="section-body">
              <div className="card-grid">
                <article className="card">
                  <h3>A compile error in React and Vue</h3>
                  <p>
                    <code>&lt;Image /&gt;</code> without <code>alt</code> does not compile.
                  </p>
                </article>
                <article className="card">
                  <h3>A red overlay in every framework</h3>
                  <p>
                    In development, wrong markup turns red and logs the WCAG criterion it breaks.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section
          id="distribution"
          className="band section"
          data-paint="3"
          aria-labelledby="distribution-h"
        >
          <div className="inner">
            <div className="section-head">
              <h2 id="distribution-h" className="section-title">
                Copied, not installed
              </h2>
            </div>
            <div className="section-body">
              <div className="card-grid">
                <article className="card">
                  <h3>Yours to read and change</h3>
                  <p>The CLI copies the source into your repo. There is no runtime package.</p>
                </article>
                <article className="card">
                  <h3>Update when you want</h3>
                  <p>
                    Run <code>artui add</code> again to take a new version. Until then your copy
                    stays as it is.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="limits" className="band section" data-paint="4" aria-labelledby="limits-h">
          <div className="inner">
            <div className="section-head">
              <h2 id="limits-h" className="section-title">
                What Artui is not
              </h2>
            </div>
            <div className="section-body">
              <ul className="limits">
                <li>
                  <strong>Not a design system.</strong>
                  <p>The styles are minimal and yours to rebrand.</p>
                </li>
                <li>
                  <strong>Not a replacement for testing.</strong>
                  <p>Still test with a screen reader and axe.</p>
                </li>
                <li>
                  <strong>Not complete.</strong>
                  <p>
                    Missing a component?{' '}
                    <a href={`${GITHUB_URL}/issues/new/choose`} target="_blank" rel="noreferrer">
                      Open an issue
                    </a>
                    .
                  </p>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="band page-footer" data-paint="deep">
        <div className="inner">
          <div>
            <p>Accessible custom elements for HTML, React, Vue, Svelte and Angular.</p>
            <nav aria-label="Footer">
              <ul>
                <li>
                  <Link href="/docs/getting-started">Docs</Link>
                </li>
                <li>
                  <Link href="/docs/components">Components</Link>
                </li>
                <li>
                  <Link href="/docs/faq">FAQ</Link>
                </li>
                <li>
                  <Link href="/docs/contributing">Contributing</Link>
                </li>
                <li>
                  <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                </li>
              </ul>
            </nav>
            {/* Gesso's footer note: the same words on every site, with this site's repo. */}
            <p className="footer-note">
              Something not quite right, or something missing?{' '}
              <a href={`${GITHUB_URL}/issues/new/choose`} target="_blank" rel="noreferrer">
                Open an issue on GitHub
              </a>
              .
            </p>
          </div>
          <LandingSignature name="Art Van der Vennet" builtIn={new Date().getFullYear()} />
        </div>
      </footer>
    </div>
  );
}
