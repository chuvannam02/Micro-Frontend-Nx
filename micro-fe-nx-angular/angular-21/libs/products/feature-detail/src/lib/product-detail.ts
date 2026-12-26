import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '@shop/cart-state';
import { ProductService } from '@shop/products-data-access';

@Component({
  selector: 'lib-product-detail',
  imports: [DecimalPipe, RouterLink],
  template: `
    @if (product(); as product) {
      <h2>{{ product.name }}</h2>
      <p>{{ product.price | number }} đ</p>
      <button type="button" (click)="cart.add(product)">Thêm vào giỏ</button>
    } @else {
      <p>Không tìm thấy sản phẩm.</p>
    }
    <a routerLink="..">Quay lại danh sách</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetail {
  /** Lấy từ `:id` trên URL. */
  readonly id = input.required<string>();

  protected readonly cart = inject(CartStore);
  protected readonly product = inject(ProductService).byId(this.id);
}
