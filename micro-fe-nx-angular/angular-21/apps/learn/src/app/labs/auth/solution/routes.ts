import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Routes } from '@angular/router';
import { authServer, provideFakeServer } from '../fake-server';
import { ForbiddenPage, OrdersPage, UsersPage } from '../pages';
import { authInterceptor } from './auth-interceptor';
import { AuthStore } from './auth-store';
import { guestGuard, loggedInGuard, restoreGuard, roleGuard } from './guards';
import { LoginPage } from './login-page';
import { AuthShell } from './shell';

export const SESSION_KEY = 'learn.auth.solution';

export const routes: Routes = [
  {
    path: '',
    component: AuthShell,
    canActivate: [restoreGuard],
    providers: [
      provideFakeServer(SESSION_KEY),
      // Request đi qua authInterceptor trước, rồi mới tới server giả.
      provideHttpClient(withInterceptors([authInterceptor, authServer])),
      // Không dùng `providedIn: 'root'`, vì store cần đúng HttpClient ở trên.
      AuthStore,
    ],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      { path: 'login', component: LoginPage, canActivate: [guestGuard] },
      {
        path: 'orders',
        component: OrdersPage,
        canActivate: [loggedInGuard],
        // Nhờ dòng này, auth-interceptor.ts cho guard chạy lại được khi phiên hết.
        runGuardsAndResolvers: 'always',
      },
      {
        path: 'users',
        component: UsersPage,
        canActivate: [loggedInGuard, roleGuard('admin')],
        runGuardsAndResolvers: 'always',
      },
      { path: 'forbidden', component: ForbiddenPage },
    ],
  },
];
