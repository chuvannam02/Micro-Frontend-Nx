import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CartItem, CartStore } from '@shop/cart-state';

@Component({
  selector: 'shop-cart-page',
  template: `
    <h2>Giỏ hàng</h2>
    <ul *ngIf="cart.items$ | async as items">
      <li *ngFor="let item of items; trackBy: trackById">
        {{ item.product.name }} x {{ item.quantity }}
        <button type="button" (click)="cart.remove(item.product.id)">
          Xoá
        </button>
      </li>
      <li *ngIf="items.length === 0">Giỏ hàng trống.</li>
    </ul>
    <p>Tổng: {{ cart.total$ | async | number }} đ</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
  constructor(readonly cart: CartStore) {}

  trackById(_index: number, item: CartItem): string {
    return item.product.id;
  }
}
