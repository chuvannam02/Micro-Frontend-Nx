import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

/** Hiện chữ thường, riêng phần nằm giữa hai dấu ` thì hiện dạng code. */
@Component({
  selector: 'app-rich-text',
  template: `@for (part of parts(); track $index) {
    @if ($odd) {
      <code>{{ part }}</code>
    } @else {
      <span>{{ part }}</span>
    }
  }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichText {
  readonly text = input.required<string>();
  protected readonly parts = computed(() => this.text().split('`'));
}
