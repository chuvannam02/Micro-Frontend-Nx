import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FakeServer } from './fake-server';

/** Bảng điều khiển server giả. File này có sẵn, bạn không cần sửa. */
@Component({
  selector: 'app-server-panel',
  template: `
    <fieldset>
      <legend>Server giả</legend>
      <button type="button" (click)="server.cut()">Ngắt kết nối</button>
      <button type="button" (click)="server.supportSays()">
        Nhân viên nhắn một tin
      </button>
      <button
        type="button"
        [disabled]="server.hasOldMessages()"
        (click)="server.addOldMessages()"
      >
        Nạp 200 tin cũ
      </button>
      <label>
        <input
          #refuse
          type="checkbox"
          [checked]="server.refusing()"
          (change)="server.refusing.set(refuse.checked)"
        />
        Từ chối kết nối mới
      </label>
      <label>
        <input
          #silent
          type="checkbox"
          [checked]="server.silent()"
          (change)="server.silent.set(silent.checked)"
        />
        Lưu tin nhưng không xác nhận
      </label>
      <details>
        <summary>Nhật ký của server, mới nhất ở trên cùng</summary>
        <ul>
          @for (line of server.log(); track $index) {
            <li>{{ line }}</li>
          } @empty {
            <li>Chưa có gì. Server chưa nhận được kết nối nào.</li>
          }
        </ul>
      </details>
    </fieldset>
  `,
  styles: `
    summary {
      cursor: pointer;
    }

    ul {
      font-size: 0.85rem;
      margin: 4px 0 8px;
      max-height: 200px;
      overflow-y: auto;
    }

    li {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerPanel {
  protected readonly server = inject(FakeServer);
}
