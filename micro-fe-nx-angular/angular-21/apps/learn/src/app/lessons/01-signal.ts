import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-signal-lesson',
  template: `
    <h3>Đọc và ghi</h3>
    <p>
      Số đếm: <strong data-testid="count">{{ count() }}</strong>
    </p>
    <button type="button" (click)="increase()">update: +1</button>
    <button type="button" (click)="count.set(0)">set: về 0</button>

    <h3>Bẫy thường gặp với mảng</h3>
    <ul>
      @for (todo of todos(); track $index) {
        <li>{{ todo }}</li>
      }
    </ul>
    <p>
      Tổng số việc: <strong data-testid="total">{{ total() }}</strong>
    </p>
    <button type="button" (click)="addWrong()">Thêm sai cách (push)</button>
    <button type="button" (click)="addRight()">
      Thêm đúng cách (mảng mới)
    </button>
    <p>
      Bấm "sai cách": danh sách dài ra nhưng tổng đứng yên. Đó là lỗi khó thấy,
      vì màn hình trông như đúng một nửa.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignalLesson {
  // Tạo signal với giá trị đầu. Đọc bằng cách gọi như hàm: count()
  protected readonly count = signal(0);

  protected readonly todos = signal(['Học signal']);
  protected readonly total = computed(() => this.todos().length);

  protected increase(): void {
    // update: giá trị mới phụ thuộc giá trị cũ. set: thay thẳng.
    this.count.update((value) => value + 1);
  }

  protected addWrong(): void {
    // SAI: sửa bên trong mảng cũ. Signal không biết là đã đổi,
    // nên mọi computed và effect dùng nó không chạy lại.
    this.todos().push('Thêm bằng push');
  }

  protected addRight(): void {
    // ĐÚNG: tạo mảng mới.
    this.todos.update((list) => [...list, 'Thêm bằng mảng mới']);
  }
}
