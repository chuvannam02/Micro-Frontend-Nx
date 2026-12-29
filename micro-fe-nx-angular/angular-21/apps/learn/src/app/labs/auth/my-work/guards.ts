import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  UrlTree,
} from '@angular/router';
import { Role } from '../types';

/** Chặng 2. Trang mở ra sau khi đăng nhập, tính từ route của trang `login`. */
export const landingPage: (
  login: ActivatedRouteSnapshot,
  router: Router,
) => UrlTree = () => {
  throw new Error('Chặng 2 chưa làm');
};

/** Chặng 2. Chỉ cho người đã đăng nhập vào. Chưa gắn vào route nào. */
export const loggedInGuard: CanActivateFn = () => {
  throw new Error('Chặng 2 chưa làm');
};

/** Chặng 2. Chỉ cho người chưa đăng nhập vào. Chưa gắn vào route nào. */
export const guestGuard: CanActivateFn = () => {
  throw new Error('Chặng 2 chưa làm');
};

/** Chặng 4. Chờ biết phiên cũ còn hay hết. Chưa gắn vào route nào. */
export const restoreGuard: CanActivateFn = () => {
  throw new Error('Chặng 4 chưa làm');
};

/** Chặng 5. Chỉ cho người có vai trò `role` vào. Chưa gắn vào route nào. */
export const roleGuard: (role: Role) => CanActivateFn = () => () => {
  throw new Error('Chặng 5 chưa làm');
};
