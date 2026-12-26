import { Routes } from '@angular/router';
import { OrdersPage } from './orders-page';

/** Được expose ra ngoài với tên './Routes' trong federation.config.mjs. */
export const appRoutes: Routes = [{ path: '', component: OrdersPage }];
