import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';

/** Component con. */
@Component({
  selector: 'app-rating',
  template: `
    <p>{{ label() }}: {{ value() }}/{{ max() }}</p>
    @for (star of stars(); track star) {
      <button
        type="button"
        [attr.aria-pressed]="star <= value()"
        (click)="value.set(star)"
      >
        {{ star }}
      </button>
    }
    <button type="button" (click)="confirmed.emit(value())">Gửi</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rating {
  // Bắt buộc: cha quên truyền là lỗi ngay khi build.
  readonly label = input.required<string>();
  // Có mặc định, và đổi chuỗi "3" trong template thành số.
  readonly max = input(5, { transform: numberAttribute });
  // Hai chiều: cha dùng [(value)].
  readonly value = model(0);
  // Sự kiện gửi lên cha.
  readonly confirmed = output<number>();

  // input là signal, nên computed dùng được ngay. Không cần ngOnChanges.
  protected readonly stars = computed(() =>
    Array.from({ length: this.max() }, (_, index) => index + 1),
  );
}

/** Component cha. */
@Component({
  selector: 'app-component-io-lesson',
  imports: [Rating],
  template: `
    <app-rating
      label="Chất lượng"
      max="3"
      [(value)]="rating"
      (confirmed)="send($event)"
    />
    <p>
      Cha thấy: <strong data-testid="parent">{{ rating() }}</strong>
    </p>
    <button type="button" (click)="rating.set(0)">Cha đặt lại về 0</button>
    <p data-testid="sent">{{ sent() }}</p>

    <h3>viewChild</h3>
    <input #comment placeholder="Nhận xét" />
    <button type="button" (click)="focusComment()">Đưa con trỏ vào ô</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComponentIoLesson {
  protected readonly rating = signal(0);
  protected readonly sent = signal('Chưa gửi');

  // Thay cho @ViewChild, cũng là signal.
  private readonly comment =
    viewChild.required<ElementRef<HTMLInputElement>>('comment');

  protected send(value: number): void {
    this.sent.set(`Đã gửi ${value} điểm`);
  }

  protected focusComment(): void {
    this.comment().nativeElement.focus();
  }
}
