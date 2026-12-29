import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Thay cho `BrowserAnimationsModule` và `animations: [trigger(...)]` của Angular 13.
 * Cả hai đã deprecated từ bản 20.2, dự định gỡ ở bản 23.
 */
@Component({
  selector: 'app-animate-lesson',
  // Không cần import hay provider: đây là cú pháp có sẵn của template.
  template: `
    <button type="button" (click)="add()">Thêm thông báo</button>
    <p>
      Trong dữ liệu: <strong data-testid="data">{{ notices().length }}</strong>
    </p>
    <p>
      Trong DOM: <strong data-testid="dom">{{ inDom() }}</strong>
    </p>
    <ul #list>
      @for (id of notices(); track id) {
        <!-- Angular chỉ thêm class, chuyển động nằm trong CSS. Animation viết bằng
             JavaScript thì dùng (animate.leave)="run($event)", và phải tự gọi
             $event.animationComplete() khi xong. -->
        <li animate.enter="entering" animate.leave="leaving">
          Thông báo {{ id }}
          <button
            type="button"
            [attr.aria-label]="'Đóng thông báo ' + id"
            (click)="close(id)"
          >
            Đóng
          </button>
        </li>
      }
    </ul>
    <p>
      Bấm Đóng: dữ liệu giảm ngay, còn thẻ ở lại trong DOM tới khi animation
      chạy xong.
    </p>
  `,
  styles: `
    ul {
      padding: 0;
    }

    li {
      align-items: center;
      border: 1px solid var(--line);
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      margin: 8px 0;
      padding: 4px 12px;
    }

    .entering {
      animation: fade 600ms reverse;
    }

    .leaving {
      animation: fade 2s;
    }

    @keyframes fade {
      to {
        opacity: 0;
        transform: translateX(-32px);
      }
    }

    /* Máy bật giảm chuyển động thì không có animation, và Angular gỡ thẻ ngay.
       Đừng viết ngược lại, tức là đặt animation trong một khối @media. Ở bản
       production, Angular 21.2 đổi tên @keyframes nhưng bỏ sót animation nằm
       trong @media, nên hiệu ứng mất dù lúc chạy dev vẫn đúng. */
    @media (prefers-reduced-motion: reduce) {
      .entering,
      .leaving {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnimateLesson {
  protected readonly notices = signal([1, 2, 3]);
  protected readonly inDom = signal(0);

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private nextId = 4;

  constructor() {
    // Lúc Angular gỡ thẻ thì không có signal nào đổi, nên nhờ trình duyệt báo
    // mỗi khi số thẻ trong danh sách thay đổi.
    afterRenderEffect({
      read: (onCleanup) => {
        const list = this.list().nativeElement;
        const count = () => this.inDom.set(list.children.length);
        const observer = new MutationObserver(count);
        observer.observe(list, { childList: true });
        onCleanup(() => observer.disconnect());
        count();
      },
    });
  }

  protected add(): void {
    const id = this.nextId++;
    this.notices.update((ids) => [...ids, id]);
  }

  protected close(id: number): void {
    this.notices.update((ids) => ids.filter((other) => other !== id));
  }
}
