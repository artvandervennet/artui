import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { forwardRef } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [forwardRef(() => ResultsPages)],
  template: `
    <p>Showing results {{ page * 10 - 9 }} to {{ page * 10 }}.</p>
    <app-results-pages [page]="page" [items]="items" />
  `,
})
export class App {
  protected readonly page = Number(new URLSearchParams(location.search).get('page') ?? 4);
  protected readonly items = getItems(this.page);
}

@Component({
  selector: 'app-results-pages',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <artui-pagination page-count="12">
      <nav aria-label="Pagination">
        @if (page() > 1) {
          <a [href]="'?page=' + (page() - 1)" rel="prev" aria-label="Previous page"></a>
        } @else {
          <span aria-hidden="true"></span>
        }
        <ul>
          @for (item of items(); track $index) {
            @if (item === 'gap') {
              <li>&hellip;</li>
            } @else {
              <li>
                <a [href]="'?page=' + item" [attr.aria-label]="'Page ' + item" [attr.aria-current]="item === page() ? 'page' : null">{{ item }}</a>
              </li>
            }
          }
        </ul>
        @if (page() < 12) {
          <a [href]="'?page=' + (page() + 1)" rel="next" aria-label="Next page"></a>
        } @else {
          <span aria-hidden="true"></span>
        }
      </nav>
    </artui-pagination>
  `,
})
export class ResultsPages {
  readonly page = input.required<number>();
  /** The pages to show, with 'gap' for the ones left out: [1, 'gap', 3, 4, 5, 'gap', 12]. */
  readonly items = input.required<(number | 'gap')[]>();
}

/** The first and last page, the current one and its neighbours, with a gap where pages are left out. */
function getItems(page: number): (number | 'gap')[] {
  const shown = [...new Set([1, page - 1, page, page + 1, 12])]
    .filter((item) => item >= 1 && item <= 12)
    .sort((a, b) => a - b);
  return shown.flatMap((item, index) =>
    index > 0 && item - shown[index - 1] > 1 ? ['gap' as const, item] : [item],
  );
}
