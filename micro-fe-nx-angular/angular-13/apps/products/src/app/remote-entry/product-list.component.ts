import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CartStore, Product } from '@shop/cart-state';
import { ProductService } from '@shop/products-data-access';

@Component({
  selector: 'shop-product-list',
  template: `
    <h2>Sản phẩm</h2>
    <ul>
      <li *ngFor="let product of products$ | async; trackBy: trackById">
        <a [routerLink]="[product.id]">{{ product.name }}</a> -
        {{ product.price | number }} đ
        <button type="button" (click)="cart.add(product)">Thêm vào giỏ</button>
        <a [routerLink]="[product.id, 'reviews']">Đánh giá</a>
      </li>
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent {
  readonly products$ = this.productService.getAll();

  constructor(
    readonly cart: CartStore,
    private readonly productService: ProductService
  ) {}

  trackById(_index: number, product: Product): string {
    return product.id;
  }
}
