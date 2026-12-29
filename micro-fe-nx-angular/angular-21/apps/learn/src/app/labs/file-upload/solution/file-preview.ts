import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
} from '@angular/core';

/** Ảnh nhỏ của file. File không phải ảnh thì hiện chữ PDF. */
@Component({
  selector: 'app-file-preview',
  template: `
    @if (url(); as src) {
      <img data-testid="preview" alt="" [src]="src" />
    } @else {
      <span aria-hidden="true">PDF</span>
    }
  `,
  styles: `
    img,
    span {
      border: 1px solid var(--line);
      border-radius: 6px;
      box-sizing: border-box;
      display: grid;
      height: 48px;
      object-fit: cover;
      place-items: center;
      width: 48px;
    }

    span {
      color: var(--muted);
      font-size: 0.8rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilePreview {
  readonly file = input.required<File>();
  protected readonly url = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      const file = this.file();
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      this.url.set(url);
      // Không thu hồi thì trình duyệt giữ file cho tới khi tải lại hoặc đóng trang.
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }
}
