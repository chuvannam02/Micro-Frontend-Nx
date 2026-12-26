import { Injectable } from '@angular/core';
import { CartItem } from '@shop/cart-state';
import { BehaviorSubject } from 'rxjs';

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
  private readonly ordersSubject = new BehaviorSubject<Order[]>([]);
  readonly orders$ = this.ordersSubject.asObservable();

  place(items: CartItem[]): void {
    const orders = this.ordersSubject.value;
    const total = items.reduce(
      (sum, item) => sum + item.quantity * item.product.price,
      0
    );
    this.ordersSubject.next([
      ...orders,
      { id: orders.length + 1, items, total },
    ]);
  }
}
