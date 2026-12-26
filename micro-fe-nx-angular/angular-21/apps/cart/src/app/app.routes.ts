import { Routes } from '@angular/router';
import { CartPage } from './cart-page';

/** Được expose ra ngoài với tên './Routes' trong federation.config.mjs. */
export const appRoutes: Routes = [{ path: '', component: CartPage }];
