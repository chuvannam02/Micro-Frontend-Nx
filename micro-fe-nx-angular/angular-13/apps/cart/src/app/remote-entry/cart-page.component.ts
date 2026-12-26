import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CartItem, CartStore } from '@shop/cart-state';
import { OrderStore } from '@shop/order-state';

@Component({
  selector: 'shop-cart-page',
  template: `
    <h2>Giỏ hàng</h2>
    <ng-container *ngIf="cart.items$ | async as items">
      <ul>
        <li *ngFor="let item of items; trackBy: trackById">
          {{ item.product.name }} x {{ item.quantity }}
          <button type="button" (click)="cart.remove(item.product.id)">
            Xoá
          </button>
        </li>
        <li *ngIf="items.length === 0">Giỏ hàng trống.</li>
      </ul>
      <p>Tổng: {{ cart.total$ | async | number }} đ</p>
      <button *ngIf="items.length > 0" type="button" (click)="checkout(items)">
        Đặt hàng
      </button>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
  constructor(readonly cart: CartStore, private readonly orders: OrderStore) {}

  checkout(items: CartItem[]): void {
    this.orders.place(items);
    this.cart.clear();
  }

  trackById(_index: number, item: CartItem): string {
    return item.product.id;
  }
}
