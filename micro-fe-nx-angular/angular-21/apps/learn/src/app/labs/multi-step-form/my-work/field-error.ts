import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

/** Chặng 1: hiện lỗi của một ô. */
@Component({
  selector: 'app-field-error',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldError {
  readonly field = input.required<FieldTree<unknown>>();
}
