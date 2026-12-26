import {
  ChangeDetectionStrategy,
  Component,
  effect,
  signal,
  untracked,
} from '@angular/core';

export const STORAGE_KEY = 'learn.draft';

@Component({
  selector: 'app-effect-lesson',
  template: `
    <label>
      Nội dung nháp
      <input #text [value]="draft()" (input)="draft.set(text.value)" />
    </label>
    <label>
      Người viết
      <input #who [value]="author()" (input)="author.set(who.value)" />
    </label>
    <p data-testid="status">{{ status() }}</p>
    <p>
      Sửa nội dung: tự lưu sau 0,5 giây. Chỉ sửa người viết: không lưu, vì
      effect đọc nó bằng untracked.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EffectLesson {
  protected readonly draft = signal(localStorage.getItem(STORAGE_KEY) ?? '');
  protected readonly author = signal('An');
  protected readonly status = signal('Chưa có thay đổi');

  constructor() {
    // effect chạy lần đầu, rồi chạy lại mỗi khi signal nó đã đọc thay đổi.
    effect((onCleanup) => {
      const draft = this.draft(); // có theo dõi
      const author = untracked(this.author); // đọc nhưng không theo dõi

      const timer = setTimeout(() => {
        localStorage.setItem(STORAGE_KEY, draft);
        this.status.set(`${author} đã lưu: "${draft}"`);
      }, 500);

      // Chạy trước lần effect kế tiếp và khi component bị huỷ.
      onCleanup(() => clearTimeout(timer));
    });
  }
}
