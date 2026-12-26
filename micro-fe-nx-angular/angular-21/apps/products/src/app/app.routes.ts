import { Routes } from '@angular/router';
import { ProductList } from './product-list';

/** Được expose ra ngoài với tên './Routes' trong federation.config.mjs. */
export const appRoutes: Routes = [
  { path: '', component: ProductList },
  {
    path: ':id/reviews',
    loadComponent: () =>
      import('@shop/products-feature-reviews').then((m) => m.Reviews),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('@shop/products-feature-detail').then((m) => m.ProductDetail),
  },
];
