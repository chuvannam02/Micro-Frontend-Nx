import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CartPageComponent } from './cart-page.component';

/** Được expose ra ngoài với tên './Module' trong module-federation.config.js. */
@NgModule({
  declarations: [CartPageComponent],
  imports: [
    CommonModule,
    RouterModule.forChild([{ path: '', component: CartPageComponent }]),
  ],
})
export class RemoteEntryModule {}
