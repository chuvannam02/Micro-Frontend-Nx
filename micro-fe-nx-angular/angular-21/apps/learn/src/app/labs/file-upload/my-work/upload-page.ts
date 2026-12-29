import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ServerPanel } from '../server-panel';

@Component({
  selector: 'app-upload-page',
  imports: [ServerPanel],
  template: `
    <p>
      Trang này còn trống. Bắt đầu chặng 1 từ
      <code>my-work/upload-store.ts</code>, rồi hiện kết quả trong
      <code>my-work/upload-page.ts</code>.
    </p>
    <app-server-panel />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadPage {}
