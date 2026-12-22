import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-root',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <artui-skip-link><a href="#main">Skip to main content</a></artui-skip-link>
    <header>
      <nav aria-label="Site">
        <a href="#docs">Docs</a>
        <a href="#getting-started">Getting started</a>
        <a href="#principles">Principles</a>
        <a href="#faq">FAQ</a>
      </nav>
    </header>
    <main id="main">
      <p>The main content starts here.</p>
    </main>
  `,
})
export class App {}
