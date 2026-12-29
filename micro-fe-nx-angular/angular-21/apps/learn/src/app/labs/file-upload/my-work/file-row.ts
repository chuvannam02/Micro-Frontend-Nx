import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UploadItem } from '../types';

/** Một dòng trong danh sách, lớn dần qua các chặng. Chưa có template nào dùng. */
@Component({
  selector: 'app-file-row',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileRow {
  readonly item = input.required<UploadItem>();
}
