import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { Credentials, DEMO_ACCOUNTS } from './types';

/** Hai tài khoản để thử, hiện ở trang đăng nhập. */
@Component({
  selector: 'app-demo-accounts',
  template: `
    <p>Tài khoản để thử:</p>
    <ul>
      @for (account of accounts; track account.email) {
        <li>
          <code>{{ account.email }}</code
          >, mật khẩu <code>{{ account.password }}</code> ({{ account.role }})
          <button
            type="button"
            [attr.aria-label]="'Điền ' + account.email"
            (click)="choose(account)"
          >
            Điền
          </button>
        </li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoAccounts {
  /** Tài khoản vừa được bấm `Điền`. */
  readonly pick = output<Credentials>();

  protected readonly accounts = DEMO_ACCOUNTS;

  protected choose({ email, password }: Credentials): void {
    this.pick.emit({ email, password });
  }
}
