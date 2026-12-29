import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap } from 'rxjs';
import { AuthStore } from './auth-store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Xét từ đầu địa chỉ, vì server của bên khác cũng có thể có /api/ ở giữa.
  const needsToken =
    req.url.startsWith('/api/') && !req.url.startsWith('/api/auth/');
  if (!needsToken) return next(req);

  const store = inject(AuthStore);
  const router = inject(Router);

  // Đọc token lúc gửi, nên lần gửi lại mang token mới.
  const send = () => {
    const token = store.accessToken();
    return next(
      token
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : req,
    );
  };

  return send().pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) throw error;
      return store.refresh().pipe(
        catchError(() => {
          // Cho guard của trang đang mở chạy lại, nó sẽ đưa về trang đăng nhập.
          router.navigateByUrl(router.url, { onSameUrlNavigation: 'reload' });
          throw error;
        }),
        switchMap(send),
      );
    }),
  );
};
