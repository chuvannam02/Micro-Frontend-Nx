import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ProductListComponent } from './product-list.component';

/** Được expose ra ngoài với tên './Module' trong module-federation.config.js. */
@NgModule({
  declarations: [ProductListComponent],
  imports: [
    CommonModule,
    RouterModule.forChild([
      { path: '', component: ProductListComponent },
      {
        path: ':id/reviews',
        loadChildren: () =>
          import('@shop/products-feature-reviews').then((m) => m.ReviewsModule),
      },
      {
        path: ':id',
        loadChildren: () =>
          import('@shop/products-feature-detail').then(
            (m) => m.ProductsFeatureDetailModule
          ),
      },
    ]),
  ],
})
export class RemoteEntryModule {}
