import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

/** Lỗi của một ô, hoặc của cả một danh sách. Chỉ hiện sau khi đã chạm vào. */
@Component({
  selector: 'app-field-error',
  template: `
    @if (field()().touched()) {
      @for (error of field()().errors(); track error.kind) {
        <p class="error">{{ error.message }}</p>
      }
    }
  `,
  // Để trình đọc màn hình đọc lỗi ngay khi nó hiện ra.
  host: { 'aria-live': 'polite' },
  styles: `
    :host {
      display: block;
    }

    p {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldError {
  readonly field = input.required<FieldTree<unknown>>();
}
