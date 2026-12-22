import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { forwardRef, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [forwardRef(() => UploadProgress)],
  template: `
    <button type="button" (click)="upload()">Upload 8 files</button>
    <app-upload-progress [done]="done()" />
  `,
})
export class App {
  protected readonly done = signal(0);
  private timer?: ReturnType<typeof setInterval>;

  // A stand-in for an upload: one file every 600 ms.
  protected upload(): void {
    clearInterval(this.timer);
    this.done.set(0);
    this.timer = setInterval(() => {
      this.done.update((count) => count + 1);
      if (this.done() === 8) clearInterval(this.timer);
    }, 600);
  }
}

@Component({
  selector: 'app-upload-progress',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <label for="upload">Uploading files</label>
    <artui-progress>
      <progress id="upload" max="8" [value]="done()"></progress>
      <span data-artui-value>{{ done() }} of 8 files</span>
    </artui-progress>
  `,
})
export class UploadProgress {
  done = input.required<number>();
}
