import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FakeServer } from './fake-server';

/** Khung điều khiển server giả. File này có sẵn, bạn không cần sửa. */
@Component({
  selector: 'app-server-panel',
  template: `
    <fieldset>
      <legend>Server giả</legend>
      <p>Đổi trạng thái của server. App chỉ biết khi gửi request kế tiếp.</p>
      <button type="button" (click)="server.expireToken()">
        Làm token hết hạn
      </button>
      <button type="button" (click)="server.endSession()">
        Kết thúc phiên
      </button>
      <label>
        <input
          #admin
          type="checkbox"
          [checked]="server.staffIsAdmin()"
          (change)="server.setStaffIsAdmin(admin.checked)"
        />
        Cho nhân viên làm admin
      </label>
      <label>
        <input
          #broken
          type="checkbox"
          [checked]="server.broken()"
          (change)="server.broken.set(broken.checked)"
        />
        Trả lời lỗi 500 cho mọi request
      </label>

      <p>Gửi thử request, đi qua interceptor của app như mọi request khác.</p>
      <button
        type="button"
        (click)="send('/api/orders', '/api/orders', '/api/orders')"
      >
        Gửi 3 request cùng lúc
      </button>
      <button
        type="button"
        (click)="
          send(
            'https://doi-tac.example/api/orders',
            '//doi-tac.example/api/orders'
          )
        "
      >
        Gọi server của bên khác
      </button>

      <p>Nhật ký, mới nhất ở dưới cùng:</p>
      <ul>
        @for (line of server.log(); track $index) {
          <li>{{ line }}</li>
        } @empty {
          <li>Chưa có request nào.</li>
        }
      </ul>
    </fieldset>
  `,
  styles: `
    p {
      margin: 12px 0 4px;
    }

    ul {
      margin: 0 0 8px;
    }

    li {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerPanel {
  protected readonly server = inject(FakeServer);
  private readonly http = inject(HttpClient);

  /** Kết quả xem ở nhật ký, nên ở đây không làm gì khi có lỗi. */
  protected send(...urls: string[]): void {
    for (const url of urls) {
      this.http.get(url).subscribe({ error: () => undefined });
    }
  }
}
