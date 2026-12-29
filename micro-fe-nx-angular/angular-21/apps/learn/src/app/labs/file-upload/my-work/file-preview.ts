import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Chặng 5. Ảnh nhỏ của một file. Chưa có template nào dùng. */
@Component({
  selector: 'app-file-preview',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilePreview {
  readonly file = input.required<File>();
}
