import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { OrdersPageComponent } from './orders-page.component';

/** Được expose ra ngoài với tên './Module' trong module-federation.config.js. */
@NgModule({
  declarations: [OrdersPageComponent],
  imports: [
    CommonModule,
    RouterModule.forChild([{ path: '', component: OrdersPageComponent }]),
  ],
})
export class RemoteEntryModule {}
