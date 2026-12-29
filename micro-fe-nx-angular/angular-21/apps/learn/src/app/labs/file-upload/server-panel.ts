import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { UploadServer } from './fake-server';

/** Khung điều khiển server giả. File này có sẵn, bạn không cần sửa. */
@Component({
  selector: 'app-server-panel',
  template: `
    <fieldset>
      <legend>Server giả</legend>
      <p>
        Đang nhận
        <strong data-testid="receiving">{{ server.receiving() }}</strong>
        file.
      </p>
      <label>
        <input
          #box
          type="checkbox"
          [checked]="server.refusing()"
          (change)="server.refusing.set(box.checked)"
        />
        Từ chối các file gửi tới từ lúc này
      </label>
    </fieldset>
  `,
  styles: `
    p {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerPanel {
  protected readonly server = inject(UploadServer);
}
