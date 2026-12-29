import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FakeProductServer } from './fake-api';

/** Khung điều khiển server giả. Đã có sẵn, bạn không cần sửa. */
@Component({
  selector: 'app-server-panel',
  template: `
    <fieldset>
      <legend>Server giả</legend>
      <label>
        <input
          #box
          type="checkbox"
          [checked]="server.failing()"
          (change)="server.failing.set(box.checked)"
        />
        Trả lời lỗi cho mọi request
      </label>
      <p>Các request gần nhất, mới nhất ở trên:</p>
      <ul>
        @for (line of server.log(); track $index) {
          <li>
            <code>{{ line }}</code>
          </li>
        } @empty {
          <li>Chưa có request nào.</li>
        }
      </ul>
    </fieldset>
  `,
  styles: `
    p,
    ul {
      margin: 0;
    }

    li {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerPanel {
  protected readonly server = inject(FakeProductServer);
}
