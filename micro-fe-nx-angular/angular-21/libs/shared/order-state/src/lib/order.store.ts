import { Injectable, signal } from '@angular/core';
import { CartItem } from '@shop/cart-state';

export interface Order {
  id: number;
  items: CartItem[];
  total: number;
}

/**
 * Cách cart gửi đơn hàng sang orders mà hai app không cần import nhau.
 * Dữ liệu mất khi tải lại trang. Đơn hàng thật phải lưu qua API.
 */
@Injectable({ providedIn: 'root' })
export class OrderStore {
  private readonly _orders = signal<Order[]>([]);
  readonly orders = this._orders.asReadonly();

  place(items: CartItem[]): void {
    const total = items.reduce(
      (sum, item) => sum + item.quantity * item.product.price,
      0,
    );
    this._orders.update((orders) => [
      ...orders,
      { id: orders.length + 1, items, total },
    ]);
  }
}
