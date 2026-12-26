import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '@shop/cart-state';
import { ProductService } from '@shop/products-data-access';

@Component({
  selector: 'app-product-list',
  imports: [DecimalPipe, RouterLink],
  template: `
    <h2>Sản phẩm</h2>
    <ul>
      @for (product of products(); track product.id) {
        <li>
          <a [routerLink]="[product.id]">{{ product.name }}</a> -
          {{ product.price | number }} đ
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
  protected readonly products = inject(ProductService).products;
}
