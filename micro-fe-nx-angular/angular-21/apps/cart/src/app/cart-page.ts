import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CartStore } from '@shop/cart-state';

@Component({
  selector: 'app-cart-page',
  imports: [DecimalPipe],
  template: `
    <h2>Giỏ hàng</h2>
    <ul>
      @for (item of cart.items(); track item.product.id) {
        <li>
          {{ item.product.name }} x {{ item.quantity }}
          <button type="button" (click)="cart.remove(item.product.id)">
            Xoá
          </button>
        </li>
      } @empty {
        <li>Giỏ hàng trống.</li>
      }
    </ul>
    <p>Tổng: {{ cart.total() | number }} đ</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage {
  protected readonly cart = inject(CartStore);
}
