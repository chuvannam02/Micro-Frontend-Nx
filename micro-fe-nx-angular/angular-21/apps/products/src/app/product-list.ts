import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore, Product } from '@shop/cart-state';

@Component({
  selector: 'app-product-list',
  imports: [DecimalPipe, RouterLink],
  template: `
    <h2>Sản phẩm</h2>
    <ul>
      @for (product of products; track product.id) {
        <li>
          {{ product.name }} - {{ product.price | number }} đ
          <button type="button" (click)="cart.add(product)">
            Thêm vào giỏ
          </button>
          <a [routerLink]="[product.id, 'reviews']">Đánh giá</a>
        </li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductList {
  protected readonly cart = inject(CartStore);
  protected readonly products: Product[] = [
    { id: '1', name: 'Bàn phím', price: 900000 },
    { id: '2', name: 'Chuột', price: 350000 },
    { id: '3', name: 'Tai nghe', price: 1200000 },
  ];
}
