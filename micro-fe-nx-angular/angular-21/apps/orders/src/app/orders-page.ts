import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OrderStore } from '@shop/order-state';

@Component({
  selector: 'app-orders-page',
  imports: [DecimalPipe],
  template: `
    <h2>Đơn hàng</h2>
    <ul>
      @for (order of store.orders(); track order.id) {
        <li>Đơn #{{ order.id }}: {{ order.total | number }} đ</li>
      } @empty {
        <li>Chưa có đơn hàng.</li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPage {
  protected readonly store = inject(OrderStore);
}
