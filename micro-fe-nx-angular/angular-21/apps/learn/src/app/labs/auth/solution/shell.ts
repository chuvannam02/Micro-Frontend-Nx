import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { ServerPanel } from '../server-panel';
import { AuthStore } from './auth-store';
import { HasRole } from './has-role';

@Component({
  selector: 'app-auth-shell',
  imports: [HasRole, RouterLink, RouterLinkActive, RouterOutlet, ServerPanel],
  template: `
    <nav aria-label="Menu của trang">
      <a
        routerLink="orders"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Đơn hàng</a
      >
      <a
        *appHasRole="'admin'"
        routerLink="users"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Người dùng</a
      >
      @if (store.user(); as user) {
        <span class="user">{{ user.name }}</span>
        <button type="button" (click)="logOut()">Đăng xuất</button>
      }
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

    .user {
      margin-left: auto;
    }

    button {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShell {
  protected readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected logOut(): void {
    this.store
      .logout()
      .subscribe(() =>
        this.router.navigate(['login'], { relativeTo: this.route }),
      );
  }
}
