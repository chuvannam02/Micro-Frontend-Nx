import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-computed-lesson',
  imports: [DecimalPipe],
  template: `
    <p>Đơn giá: {{ price() | number }} đ, số lượng: {{ quantity() }}</p>
    <button type="button" (click)="quantity.set(quantity() + 1)">
      Thêm 1 món
    </button>
    <button type="button" (click)="vip.set(!vip())">
      Khách VIP: {{ vip() ? 'có' : 'không' }}
    </button>
    <p>Tạm tính: {{ subtotal() | number }} đ</p>
    <p>
      Phải trả: <strong data-testid="total">{{ total() | number }}</strong> đ
    </p>

    <h3>computed có nhớ kết quả</h3>
    <button type="button" (click)="readManyTimes()">Đọc total 100 lần</button>
    <p data-testid="message">{{ message() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComputedLesson {
  protected readonly price = signal(100_000);
  protected readonly quantity = signal(1);
  protected readonly vip = signal(false);
  protected readonly message = signal('');

  // Đếm số lần tính, chỉ để minh hoạ. Code thật không nên đổi biến trong computed.
  private runs = 0;

  protected readonly subtotal = computed(() => this.price() * this.quantity());

  // computed dùng được computed khác. Angular tự biết total phụ thuộc vào đâu.
  protected readonly total = computed(() => {
    this.runs++;
    return this.vip() ? this.subtotal() * 0.9 : this.subtotal();
  });

  protected readManyTimes(): void {
    const before = this.runs;
    for (let i = 0; i < 100; i++) this.total();
    this.message.set(`Đọc 100 lần, tính lại ${this.runs - before} lần.`);
  }
}
