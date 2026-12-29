import {
  ChangeDetectionStrategy,
  Component,
  model,
  output,
} from '@angular/core';

/** Ô soạn tin. */
@Component({
  selector: 'app-composer',
  template: `
    <form (submit)="submit($event)">
      <label>
        Tin nhắn
        <!-- keydown.enter không chạy khi giữ Shift, nên Shift+Enter vẫn xuống dòng. -->
        <textarea
          #box
          rows="2"
          [value]="draft()"
          (input)="draft.set(box.value)"
          (keydown.enter)="submit($event)"
        ></textarea>
      </label>
      <button type="submit">Gửi</button>
    </form>
  `,
  styles: `
    form {
      align-items: end;
      display: flex;
      gap: 8px;
      padding: 0 12px 12px;
    }

    label {
      flex: 1;
      margin: 0;
    }

    textarea {
      box-sizing: border-box;
      display: block;
      font: inherit;
      padding: 6px 12px;
      resize: none;
      width: 100%;
    }

    button {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Composer {
  readonly draft = model.required<string>();
  readonly send = output<string>();

  protected submit(event: Event): void {
    // Enter lúc bộ gõ còn đang ghép chữ là để chốt chữ, chưa phải để gửi.
    if (event instanceof KeyboardEvent && event.isComposing) return;
    // Để trình duyệt không chèn thêm một dòng trống, hoặc tải lại trang.
    event.preventDefault();
    const text = this.draft().trim();
    if (!text) return;
    this.send.emit(text);
    this.draft.set('');
  }
}
