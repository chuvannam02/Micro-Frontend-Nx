import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Order, OrderStore } from '@shop/order-state';

@Component({
  selector: 'shop-orders-page',
  template: `
    <h2>Đơn hàng</h2>
    <ul *ngIf="store.orders$ | async as orders">
      <li *ngFor="let order of orders; trackBy: trackById">
        Đơn #{{ order.id }}: {{ order.total | number }} đ
      </li>
      <li *ngIf="orders.length === 0">Chưa có đơn hàng.</li>
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {
  constructor(readonly store: OrderStore) {}

  trackById(_index: number, order: Order): number {
    return order.id;
  }
}
