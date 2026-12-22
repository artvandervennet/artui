import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-copy-link',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <artui-tooltip kind="label">
      <button type="button" aria-labelledby="copy-tip" (click)="copyLink()">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </svg>
      </button>
      <span id="copy-tip" role="tooltip" popover="manual">Copy link</span>
    </artui-tooltip>
  `,
})
export class CopyLink {
  copyLink() {}
}
