import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-zoneless-lesson',
  template: `
    <h3>Biến thường</h3>
    <p>
      Giá trị: <strong data-testid="plain">{{ plain }}</strong>
    </p>
    <button type="button" (click)="changePlain()">Đổi sau 0,5 giây</button>

    <h3>Signal</h3>
    <p>
      Giá trị: <strong data-testid="reactive">{{ reactive() }}</strong>
    </p>
    <button type="button" (click)="changeSignal()">Đổi sau 0,5 giây</button>

    <p>
      Bấm nút đầu rồi chờ: màn hình đứng yên dù biến đã đổi. Bấm tiếp nút thứ
      hai thì cả hai số cùng nhảy, vì lúc đó Angular mới vẽ lại.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ZonelessLesson {
  protected plain = 0;
  protected readonly reactive = signal(0);

  protected changePlain(): void {
    // Ở Angular 13, Zone.js theo dõi setTimeout và tự vẽ lại.
    // Zoneless thì không ai báo cho Angular biết biến này đã đổi.
    setTimeout(() => this.plain++, 500);
  }

  protected changeSignal(): void {
    // Signal tự báo cho Angular, dù đổi ở đâu.
    setTimeout(() => this.reactive.update((value) => value + 1), 500);
  }
}
