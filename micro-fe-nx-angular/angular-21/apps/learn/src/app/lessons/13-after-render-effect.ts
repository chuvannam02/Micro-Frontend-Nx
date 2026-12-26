import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  effect,
  signal,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-after-render-effect-lesson',
  template: `
    <ul #list tabindex="0" aria-label="Tin nhắn">
      @for (id of messages(); track id) {
        <li>Tin nhắn {{ id }}</li>
      }
    </ul>
    <button type="button" (click)="add()">Thêm tin nhắn</button>
    <p>
      Số tin effect đếm được trong DOM:
      <strong data-testid="effect">{{ seenByEffect() }}</strong>
    </p>
    <p>
      Số tin afterRenderEffect đếm được:
      <strong data-testid="after-render">{{ seenAfterRender() }}</strong>
    </p>
    <p>
      effect chạy trước khi Angular vẽ, nên thiếu tin vừa thêm. Lần đầu nó đếm
      được 0, vì chưa có tin nào được vẽ.
    </p>

    <label>
      Bản nháp (không liên quan tới danh sách)
      <input #text [value]="draft()" (input)="draft.set(text.value)" />
    </label>
    <p>
      Đã gõ {{ draft().length }} ký tự, afterRenderEffect đã chạy
      <strong data-testid="runs">{{ runs() }}</strong> lần.
    </p>
  `,
  styles: `
    ul {
      border: 1px solid var(--line);
      border-radius: 6px;
      height: 8rem;
      margin: 0 0 8px;
      overflow-y: auto;
    }

    li {
      padding: 4px 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AfterRenderEffectLesson {
  protected readonly messages = signal([1, 2, 3, 4]);
  protected readonly draft = signal('');
  protected readonly seenByEffect = signal(0);
  protected readonly seenAfterRender = signal(0);
  protected readonly runs = signal(0);

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    // Chạy TRƯỚC khi Angular cập nhật DOM của component này.
    effect(() => {
      this.messages();
      this.seenByEffect.set(this.countItems());
    });

    // Chạy SAU khi vẽ xong, và chỉ khi signal nó đọc đã đổi. Ở Angular 13 phải
    // dùng ngAfterViewChecked (chạy sau mọi lần kiểm tra) hoặc chờ bằng setTimeout.
    afterRenderEffect({
      // earlyRead đo trước khi sửa, write sửa, read đọc sau khi sửa. Angular chạy từng
      // bước cho cả app, để trình duyệt không phải tính lại bố cục nhiều lần.
      earlyRead: () => {
        this.messages();
        return this.list().nativeElement.scrollHeight;
      },
      // height là signal chứa kết quả của earlyRead.
      write: (height) => {
        this.list().nativeElement.scrollTop = height();
      },
      read: () => {
        this.messages();
        this.seenAfterRender.set(this.countItems());
        this.runs.update((runs) => runs + 1);
      },
    });
  }

  protected add(): void {
    this.messages.update((list) => [...list, list.length + 1]);
  }

  private countItems(): number {
    return this.list().nativeElement.children.length;
  }
}
