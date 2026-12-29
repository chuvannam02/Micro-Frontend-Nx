import {
  ChangeDetectionStrategy,
  Component,
  output,
  signal,
} from '@angular/core';
import { ACCEPTED_TYPES } from '../types';

/** Nơi chọn file: bấm để mở hộp chọn file, hoặc thả file vào. */
@Component({
  selector: 'app-drop-zone',
  // Trình duyệt chỉ cho thả khi `dragover` bị chặn, và tự mở file nếu `drop` không
  // bị chặn. Chặn ở `document` nên thả trượt ra ngoài vùng này cũng không mất trang.
  host: {
    '(document:dragover)': '$event.preventDefault()',
    '(document:drop)': '$event.preventDefault()',
  },
  template: `
    <label
      data-testid="drop-zone"
      [class.over]="over()"
      (dragenter)="over.set(true)"
      (dragleave)="over.set(false)"
      (drop)="drop($event)"
    >
      <strong>Chọn file</strong>
      {{ over() ? 'Thả ra để thêm' : 'hoặc kéo thả vào đây' }}
      <small>JPEG, PNG, WebP hoặc PDF, mỗi file nặng nhất 5 MB</small>
      <input
        #input
        type="file"
        multiple
        [accept]="accept"
        (change)="choose(input)"
      />
    </label>
  `,
  styles: `
    label {
      border: 2px dashed var(--line);
      border-radius: 8px;
      cursor: pointer;
      margin: 16px 0;
      padding: 24px 16px;
      position: relative;
      text-align: center;
    }

    label.over {
      background: light-dark(#e8f0fe, #1f2a3d);
      border-color: var(--accent);
    }

    label:has(:focus-visible) {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* Con trỏ không đi vào phần tử con, nên rê qua chữ không phát dragleave. */
    label * {
      pointer-events: none;
    }

    small {
      color: var(--muted);
      display: block;
    }

    /* Không dùng display: none, vì phím Tab sẽ bỏ qua ô này. */
    input {
      height: 1px;
      left: 50%;
      margin: 0;
      opacity: 0;
      padding: 0;
      position: absolute;
      width: 1px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropZone {
  /** Các file vừa chọn hoặc vừa thả, chưa kiểm tra gì. */
  readonly picked = output<File[]>();

  protected readonly accept = ACCEPTED_TYPES.join();
  protected readonly over = signal(false);

  protected choose(input: HTMLInputElement): void {
    // Chép ra mảng trước: xoá `value` làm rỗng luôn cả `input.files`.
    const files = [...(input.files ?? [])];
    // Có trình duyệt không phát `change` nếu ô vẫn giữ đúng file vừa chọn lại.
    input.value = '';
    this.picked.emit(files);
  }

  protected drop(event: DragEvent): void {
    this.over.set(false);
    this.picked.emit([...(event.dataTransfer?.files ?? [])]);
  }
}
