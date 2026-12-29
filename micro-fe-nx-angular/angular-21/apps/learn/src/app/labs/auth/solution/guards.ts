import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  UrlTree,
  createUrlTreeFromSnapshot,
} from '@angular/router';
import { map } from 'rxjs';
import { Role } from '../types';
import { AuthStore } from './auth-store';

/** Trang mở ra sau khi đăng nhập: trang đã muốn vào, hoặc `orders`. */
export function landingPage(
  login: ActivatedRouteSnapshot,
  router: Router,
): UrlTree {
  const wanted = login.queryParamMap.get('returnUrl') ?? '';
  // Để trình duyệt tự phân tích, vì `//trang-la.example` cũng là trang khác.
  const url = URL.parse(wanted, location.origin);
  return wanted && url?.origin === location.origin
    ? router.parseUrl(url.pathname + url.search + url.hash)
    : createUrlTreeFromSnapshot(login, ['../orders']);
}

/** Đặt ở route cha: guard của trang con chỉ chạy khi guard này đã xong. */
export const restoreGuard: CanActivateFn = () =>
  inject(AuthStore)
    .restore()
    .pipe(map(() => true));

export const loggedInGuard: CanActivateFn = (route, state) =>
  inject(AuthStore).isLoggedIn() ||
  createUrlTreeFromSnapshot(route, ['../login'], { returnUrl: state.url });

export const guestGuard: CanActivateFn = (route) =>
  !inject(AuthStore).isLoggedIn() || landingPage(route, inject(Router));

export const roleGuard =
  (role: Role): CanActivateFn =>
  (route) =>
    inject(AuthStore).user()?.role === role ||
    createUrlTreeFromSnapshot(route, ['../forbidden']);
