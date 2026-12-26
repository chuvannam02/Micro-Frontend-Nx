import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';

/** Phiên đăng nhập giả, chỉ nằm trong bộ nhớ: tải lại trang là đăng xuất. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly current = signal<string | undefined>(undefined);
  readonly token = this.current.asReadonly();

  logIn(): void {
    this.current.set('TOKEN-GIA-CHI-DE-HOC');
  }

  logOut(): void {
    this.current.set(undefined);
  }
}

export interface RequestLine {
  method: string;
  url: string;
  status: number;
  hasToken: boolean;
}

/** Các request đã có kết quả, để bài 12 hiện ra. */
@Injectable({ providedIn: 'root' })
export class RequestLog {
  private readonly all = signal<RequestLine[]>([]);
  readonly lines = this.all.asReadonly();

  add(line: RequestLine): void {
    this.all.update((lines) => [...lines, line]);
  }
}

/** Gắn token khi đã đăng nhập. */
const addToken: HttpInterceptorFn = (req, next) => {
  const token = inject(Session).token();
  if (!token) return next(req);

  // Request không sửa được, nên tạo bản sao có thêm header rồi gửi bản sao.
  // App thật cần xem req.url trước, để token không đi tới server của bên khác.
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

/** Ghi một dòng cho mỗi request, kể cả khi lỗi. */
const logRequest: HttpInterceptorFn = (req, next) => {
  const log = inject(RequestLog);
  const write = (status: number) =>
    log.add({
      method: req.method,
      url: req.urlWithParams,
      status,
      hasToken: req.headers.has('Authorization'),
    });

  // tap không đổi gì: kết quả và lỗi vẫn tới nơi gọi như cũ.
  return next(req).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) write(event.status);
      },
      error: (error: HttpErrorResponse) => write(error.status),
    }),
  );
};

// Chạy theo thứ tự trong mảng: logRequest đứng sau nên thấy request đã có token.
export const demoInterceptors: HttpInterceptorFn[] = [addToken, logRequest];
