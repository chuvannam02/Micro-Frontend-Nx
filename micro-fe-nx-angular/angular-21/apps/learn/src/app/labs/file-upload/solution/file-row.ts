import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { STATUS_LABEL, UploadItem } from '../types';
import { FilePreview } from './file-preview';
import { FileSizePipe } from './file-size';
import { UploadStore } from './upload-store';

/** Một dòng trong danh sách: ảnh nhỏ, tên, trạng thái, tiến độ và các nút. */
@Component({
  selector: 'app-file-row',
  imports: [FilePreview, FileSizePipe],
  template: `
    @let file = item().file;
    @let status = item().status;
    <app-file-preview [file]="file" />
    <div class="info">
      <strong>{{ file.name }}</strong>
      <div>
        {{ file.size | fileSize }},
        <span
          data-testid="status"
          [class.done]="status === 'done'"
          [class.error]="status === 'error'"
          >{{ label[status] }}</span
        >
      </div>
      <progress
        [attr.aria-label]="'Tiến độ ' + file.name"
        [max]="file.size"
        [value]="item().sent"
      ></progress>
    </div>
    <div>
      @if (status === 'uploading' || status === 'waiting') {
        <button
          type="button"
          [attr.aria-label]="'Huỷ ' + file.name"
          (click)="store.cancel(item().id)"
        >
          Huỷ
        </button>
      }
      @if (status === 'error' || status === 'cancelled') {
        <button
          type="button"
          [attr.aria-label]="'Tải lại ' + file.name"
          (click)="store.retry(item().id)"
        >
          Tải lại
        </button>
      }
      <button
        type="button"
        [attr.aria-label]="'Xoá ' + file.name"
        (click)="store.remove(item().id)"
      >
        Xoá
      </button>
    </div>
  `,
  styles: `
    :host {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
    }

    .info {
      flex: 1 1 200px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    progress {
      accent-color: var(--accent);
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileRow {
  readonly item = input.required<UploadItem>();

  protected readonly store = inject(UploadStore);
  protected readonly label = STATUS_LABEL;
}
