import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Routes } from '@angular/router';
import { authServer, provideFakeServer } from '../fake-server';
import { ForbiddenPage, OrdersPage, UsersPage } from '../pages';
import { authInterceptor } from './auth-interceptor';
import { AuthStore } from './auth-store';
import { LoginPage } from './login-page';
import { AuthShell } from './shell';

export const SESSION_KEY = 'learn.auth.my-work';

export const routes: Routes = [
  {
    path: '',
    component: AuthShell,
    providers: [
      provideFakeServer(SESSION_KEY),
      // Request đi qua interceptor của bạn trước, rồi mới tới server giả.
      provideHttpClient(withInterceptors([authInterceptor, authServer])),
      AuthStore,
    ],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      { path: 'login', component: LoginPage },
      { path: 'orders', component: OrdersPage },
      { path: 'users', component: UsersPage },
      { path: 'forbidden', component: ForbiddenPage },
    ],
  },
];
