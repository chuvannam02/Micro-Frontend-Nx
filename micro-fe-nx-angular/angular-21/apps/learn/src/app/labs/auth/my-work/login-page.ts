import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DemoAccounts } from '../demo-accounts';
import { Credentials } from '../types';

@Component({
  selector: 'app-login-page',
  imports: [DemoAccounts],
  template: `
    <h3>Đăng nhập</h3>
    <p>
      Chưa có form. Bắt đầu chặng 1 từ <code>my-work/auth-store.ts</code>, rồi
      viết form trong <code>my-work/login-page.ts</code>.
    </p>
    <app-demo-accounts (pick)="fill($event)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  /** Điền tài khoản mẫu vừa chọn vào form. */
  protected readonly fill: (account: Credentials) => void = () => {
    throw new Error('Chặng 1 chưa làm');
  };
}
