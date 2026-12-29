import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Cả bảng. Dùng từ chặng 2. */
@Component({
  selector: 'app-my-board',
  template: `
    <p>
      Chưa có gì ở đây. Làm chặng 1 trong <code>my-work/board.store.ts</code>,
      rồi dựng giao diện từ file <code>my-work/board.ts</code>.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board {}
