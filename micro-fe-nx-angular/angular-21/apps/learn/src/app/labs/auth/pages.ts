import { DecimalPipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Order, User } from './types';

/** Tải một danh sách lúc trang mở ra. Không biết gì về token. */
function injectList<T>(url: string) {
  const http = inject(HttpClient);
  const destroyRef = inject(DestroyRef);
  const items = signal<readonly T[] | null>(null);
  const error = signal('');

  const load = (): void => {
    items.set(null);
    error.set('');
    http
      .get<T[]>(url)
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (list) => items.set(list),
        error: ({ status }: HttpErrorResponse) =>
          error.set(`Không tải được dữ liệu (lỗi ${status}).`),
      });
  };
  load();

  const loading = computed(() => !items() && !error());
  return { items, error, loading, load };
}

@Component({
  selector: 'app-orders-page',
  imports: [DecimalPipe],
  template: `
    <h3>Đơn hàng</h3>
    <button type="button" [disabled]="list.loading()" (click)="list.load()">
      Tải lại
    </button>
    @if (list.loading()) {
      <p>Đang tải...</p>
    }
    @if (list.error()) {
      <p class="error" role="alert">{{ list.error() }}</p>
    }
    <ul>
      @for (order of list.items(); track order.id) {
        <li>{{ order.customer }}: {{ order.total | number }} đ</li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPage {
  protected readonly list = injectList<Order>('/api/orders');
}

@Component({
  selector: 'app-users-page',
  template: `
    <h3>Người dùng</h3>
    <button type="button" [disabled]="list.loading()" (click)="list.load()">
      Tải lại
    </button>
    @if (list.loading()) {
      <p>Đang tải...</p>
    }
    @if (list.error()) {
      <p class="error" role="alert">{{ list.error() }}</p>
    }
    <ul>
      @for (user of list.items(); track user.email) {
        <li>{{ user.name }} ({{ user.email }}): {{ user.role }}</li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage {
  protected readonly list = injectList<User>('/api/users');
}

@Component({
  selector: 'app-forbidden-page',
  template: `
    <h3>Không có quyền</h3>
    <p>Tài khoản của bạn không được mở trang này.</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForbiddenPage {}
