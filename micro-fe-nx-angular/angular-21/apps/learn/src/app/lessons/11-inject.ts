import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injectable,
  InjectionToken,
  Signal,
  inject,
  signal,
} from '@angular/core';

/** Đếm timer đang chạy, để bạn thấy timer có dừng thật hay không. */
@Injectable({ providedIn: 'root' })
export class RunningTimers {
  readonly count = signal(0);
}

/**
 * Component nào cần đếm giây thì gọi hàm này. Mỗi nơi gọi có số giây riêng.
 * Ở Angular 13, việc này thường cần base class hoặc mixin kèm ngOnDestroy.
 */
export function injectSeconds(): Signal<number> {
  const running = inject(RunningTimers).count;
  const seconds = signal(0);
  const timer = setInterval(() => seconds.update((value) => value + 1), 1000);
  running.update((value) => value + 1);

  // DestroyRef thuộc về nơi gọi hàm. Ở bài này đó là component Clock.
  inject(DestroyRef).onDestroy(() => {
    clearInterval(timer);
    running.update((value) => value - 1);
  });
  return seconds.asReadonly();
}

@Component({
  selector: 'app-clock',
  template: `
    <p>
      Đồng hồ đã chạy
      <strong data-testid="seconds">{{ seconds() }}</strong> giây.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Clock {
  protected readonly seconds = injectSeconds();
}

/** Có factory nên không cần khai báo ở đâu. Không ai ghi đè thì là 20. */
export const PAGE_SIZE = new InjectionToken<number>('PAGE_SIZE', {
  factory: () => 20,
});

@Component({
  selector: 'app-order-table',
  template: `<strong>{{ pageSize }} dòng mỗi trang</strong>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderTable {
  protected readonly pageSize = inject(PAGE_SIZE);
}

@Component({
  selector: 'app-side-panel',
  imports: [OrderTable],
  // Ghi đè cho component này và mọi component nằm trong nó.
  providers: [{ provide: PAGE_SIZE, useValue: 5 }],
  template: `Bảng đơn hàng trong khung bên: <app-order-table />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidePanel {}

@Component({
  selector: 'app-inject-lesson',
  imports: [Clock, OrderTable, SidePanel],
  template: `
    <h3>Hàm dùng lại được</h3>
    <button type="button" (click)="clockShown.set(!clockShown())">
      {{ clockShown() ? 'Ẩn đồng hồ' : 'Hiện đồng hồ' }}
    </button>
    @if (clockShown()) {
      <app-clock />
    }
    <p>
      Số timer đang chạy:
      <strong data-testid="timers">{{ timers.count() }}</strong>
    </p>

    <h3>InjectionToken có giá trị mặc định</h3>
    <p>Bảng đơn hàng giữa trang: <app-order-table /></p>
    <p><app-side-panel /></p>

    <h3>Gọi inject() sai chỗ</h3>
    <button type="button" (click)="injectOnClick()">
      Gọi inject() khi bấm (sai)
    </button>
    <p class="error" role="status" data-testid="wrong">{{ wrong() }}</p>
    <button type="button" (click)="useField()">
      Dùng service lấy sẵn (đúng)
    </button>
    <p role="status" data-testid="right">{{ right() }}</p>
    <p>
      inject() chỉ chạy được khi Angular đang tạo component hoặc service, hoặc
      đang gọi guard, interceptor. Hàm xử lý click chạy sau đó, nên Angular
      không biết phải tìm service ở đâu.
    </p>
  `,
  styles: `
    .error {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InjectLesson {
  // Đúng chỗ: thuộc tính được gán lúc Angular tạo component.
  protected readonly timers = inject(RunningTimers);

  protected readonly clockShown = signal(true);
  protected readonly wrong = signal('');
  protected readonly right = signal('');

  protected injectOnClick(): void {
    try {
      // SAI: lúc bấm nút thì component đã tạo xong.
      const timers = inject(RunningTimers);
      this.wrong.set(`Có ${timers.count()} timer đang chạy.`);
    } catch (error) {
      this.wrong.set(String(error));
    }
  }

  protected useField(): void {
    // ĐÚNG: dùng lại service đã lấy ở trên.
    this.right.set(`Có ${this.timers.count()} timer đang chạy.`);
  }
}
