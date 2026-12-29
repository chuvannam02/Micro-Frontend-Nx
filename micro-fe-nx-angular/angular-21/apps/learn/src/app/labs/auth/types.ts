import { Signal, Type } from '@angular/core';
import { Routes } from '@angular/router';
import { Observable } from 'rxjs';

export type Role = 'admin' | 'staff';

export interface User {
  email: string;
  name: string;
  role: Role;
}

export interface Credentials {
  email: string;
  password: string;
}

/** Câu trả lời của `POST /api/auth/login` và `POST /api/auth/refresh`. */
export interface LoginResponse {
  accessToken: string;
  user: User;
}

/** Một dòng trong câu trả lời của `GET /api/orders`. */
export interface Order {
  id: number;
  customer: string;
  /** Đơn vị: đồng. */
  total: number;
}

/** Nơi duy nhất giữ phiên đăng nhập. Menu, guard và interceptor đều hỏi nó. */
export interface AuthStoreContract {
  /** Người đang đăng nhập, `null` khi chưa đăng nhập. */
  readonly user: Signal<User | null>;
  readonly isLoggedIn: Signal<boolean>;

  /** Chặng 1. Server từ chối thì lỗi tới nơi gọi. */
  login(credentials: Credentials): Observable<unknown>;
  /** Chặng 1. Xong khi server đã kết thúc phiên. */
  logout(): Observable<unknown>;
  /** Chặng 3. Lấy access token mới. Phiên đã hết thì lỗi tới nơi gọi. */
  refresh(): Observable<unknown>;
  /** Chặng 4. Xong khi đã biết phiên cũ còn hay hết. Không bao giờ báo lỗi. */
  restore(): Observable<unknown>;
}

/** Những gì `solution/index.ts` và `my-work/index.ts` phải export. */
export interface AuthWork {
  routes: Routes;
  AuthStore: Type<AuthStoreContract>;
  /** Khoá mà server giả dùng trong `sessionStorage`. */
  SESSION_KEY: string;
}

/** Hai tài khoản có sẵn trên server giả. */
export const DEMO_ACCOUNTS: readonly (User & Credentials)[] = [
  {
    email: 'admin@example.com',
    password: 'demo-admin',
    name: 'Trần Thu Hà',
    role: 'admin',
  },
  {
    email: 'staff@example.com',
    password: 'demo-staff',
    name: 'Lê Minh An',
    role: 'staff',
  },
];
