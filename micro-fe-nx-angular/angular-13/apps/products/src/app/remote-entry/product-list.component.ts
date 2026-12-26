import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CartStore, Product } from '@shop/cart-state';

@Component({
  selector: 'shop-product-list',
  template: `
    <h2>Sản phẩm</h2>
    <ul>
      <li *ngFor="let product of products; trackBy: trackById">
        {{ product.name }} - {{ product.price | number }} đ
        <button type="button" (click)="cart.add(product)">Thêm vào giỏ</button>
        <a [routerLink]="[product.id, 'reviews']">Đánh giá</a>
      </li>
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent {
  readonly products: Product[] = [
    { id: '1', name: 'Bàn phím', price: 900000 },
    { id: '2', name: 'Chuột', price: 350000 },
    { id: '3', name: 'Tai nghe', price: 1200000 },
  ];

  constructor(readonly cart: CartStore) {}

  trackById(_index: number, product: Product): string {
    return product.id;
  }
}
