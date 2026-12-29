import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ServerPanel } from '../server-panel';

/** Khung chung của mọi trang con: menu, trang đang mở và khung server giả. */
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ServerPanel],
  template: `
    <nav aria-label="Menu của trang">
      <a
        routerLink="orders"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Đơn hàng</a
      >
      <a
        routerLink="users"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Người dùng</a
      >
    </nav>
    <router-outlet />
    <app-server-panel />
  `,
  styles: `
    nav {
      align-items: center;
      border: 1px solid var(--line);
      border-radius: 6px;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      padding: 8px 16px;
    }

    a {
      color: inherit;
    }

    a.active {
      color: var(--accent);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShell {}
