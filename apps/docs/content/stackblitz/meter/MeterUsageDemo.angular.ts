import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { forwardRef } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [forwardRef(() => Storage)],
  template: `<app-storage [used]="80" />`,
})
export class App {}

@Component({
  selector: 'app-storage',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <label for="videos">Videos</label>
    <artui-meter>
      <meter id="videos" max="100" low="70" high="90" optimum="20" [value]="used()"></meter>
      <span data-artui-value>{{ used() }} of 100 GB{{ used() > 90 ? ', full' : used() > 70 ? ', almost full' : '' }}</span>
    </artui-meter>
  `,
})
export class Storage {
  used = input.required<number>();
}
