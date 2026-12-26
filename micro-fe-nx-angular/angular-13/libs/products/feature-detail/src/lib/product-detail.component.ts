import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CartStore } from '@shop/cart-state';
import { ProductService } from '@shop/products-data-access';
import { switchMap } from 'rxjs/operators';

@Component({
  selector: 'shop-product-detail',
  template: `
    <ng-container *ngIf="product$ | async as product; else notFound">
      <h2>{{ product.name }}</h2>
      <p>{{ product.price | number }} đ</p>
      <button type="button" (click)="cart.add(product)">Thêm vào giỏ</button>
    </ng-container>
    <ng-template #notFound><p>Không tìm thấy sản phẩm.</p></ng-template>
    <a routerLink="..">Quay lại danh sách</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailComponent {
  readonly product$ = this.route.paramMap.pipe(
    switchMap((params) => this.products.getById(params.get('id') ?? ''))
  );

  constructor(
    readonly cart: CartStore,
    private readonly products: ProductService,
    private readonly route: ActivatedRoute
  ) {}
}
