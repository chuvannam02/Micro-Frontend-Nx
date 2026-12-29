import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ServerPanel } from '../server-panel';

/** Cả trang: bảng server giả đã có sẵn, khung chat là phần của bạn. */
@Component({
  selector: 'app-my-chat',
  imports: [ServerPanel],
  template: `
    <app-server-panel />

    <p>
      Chưa có gì ở đây. Làm chặng 1 trong <code>my-work/chat.store.ts</code>,
      rồi dựng giao diện từ file <code>my-work/chat.ts</code>.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chat {}
