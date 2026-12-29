import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { ServerPanel } from '../server-panel';
import { DropZone } from './drop-zone';
import { FileRow } from './file-row';
import { FileSizePipe } from './file-size';
import { UploadStore } from './upload-store';

@Component({
  selector: 'app-upload-page',
  imports: [DropZone, FileRow, FileSizePipe, ServerPanel],
  // Kho bị huỷ cùng trang. Để trong `providers` của route thì nó sống tới khi đóng app.
  providers: [UploadStore],
  host: { '(window:beforeunload)': 'warnBeforeClosing($event)' },
  template: `
    <app-drop-zone (picked)="store.add($event)" />
    <div class="error" role="alert">
      @for (file of store.refused(); track $index) {
        <p>{{ file.name }}: {{ file.reason }}</p>
      }
    </div>

    <ul>
      @for (item of store.items(); track item.id) {
        <li data-testid="file"><app-file-row [item]="item" /></li>
      } @empty {
        <li>Chưa có file nào.</li>
      }
    </ul>

    @if (store.items().length) {
      @let total = store.total();
      <p>Đã gửi {{ total.sent | fileSize }} / {{ total.size | fileSize }}</p>
      <progress
        aria-label="Tổng tiến độ"
        [max]="total.size"
        [value]="total.sent"
      ></progress>
    }
    <button type="button" [disabled]="!hasNew()" (click)="store.start()">
      Tải lên
    </button>
    <app-server-panel />
  `,
  styles: `
    ul {
      list-style: none;
      padding: 0;
    }

    li {
      border-top: 1px solid var(--line);
      padding: 12px 0;
    }

    p {
      margin: 0 0 4px;
      overflow-wrap: anywhere;
    }

    progress {
      accent-color: var(--accent);
      display: block;
      margin-bottom: 8px;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadPage {
  /** Guard trong routes.ts cũng đọc kho này. */
  readonly store = inject(UploadStore);

  protected readonly hasNew = computed(() =>
    this.store.items().some(({ status }) => status === 'new'),
  );

  protected warnBeforeClosing(event: Event): void {
    if (this.store.busy()) event.preventDefault();
  }
}
