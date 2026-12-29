import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, tap } from 'rxjs';
import { AuthStoreContract, Credentials, LoginResponse } from '../types';

@Injectable()
export class AuthStore implements AuthStoreContract {
  private readonly http = inject(HttpClient);

  // Chỉ nằm trong bộ nhớ. Tải lại trang là mất, khi đó restore() xin lại.
  private readonly session = signal<LoginResponse | null>(null);
  readonly user = computed(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly accessToken = computed(() => this.session()?.accessToken);

  private refreshing?: Observable<unknown>;
  private restoring?: Observable<unknown>;

  login(credentials: Credentials): Observable<unknown> {
    return this.http
      .post<LoginResponse>('/api/auth/login', credentials)
      .pipe(tap((session) => this.session.set(session)));
  }

  logout(): Observable<unknown> {
    // Chỉ server xoá được cookie HttpOnly, nên chờ server xong mới xoá ở đây.
    return this.http
      .post('/api/auth/logout', null)
      .pipe(tap(() => this.session.set(null)));
  }

  refresh(): Observable<unknown> {
    // Ai gọi trong lúc đang chờ thì dùng chung request đó.
    this.refreshing ??= this.http
      .post<LoginResponse>('/api/auth/refresh', null)
      .pipe(
        tap({
          next: (session) => this.session.set(session),
          error: () => this.session.set(null),
        }),
        // Bỏ đi khi xong, để lần hết hạn sau gửi request mới.
        finalize(() => (this.refreshing = undefined)),
        shareReplay(1),
      );
    return this.refreshing;
  }

  restore(): Observable<unknown> {
    // Giữ lại kết quả: mỗi lần tải trang chỉ hỏi server một lần.
    this.restoring ??= this.refresh().pipe(
      catchError(() => of(null)),
      shareReplay(1),
    );
    return this.restoring;
  }
}
