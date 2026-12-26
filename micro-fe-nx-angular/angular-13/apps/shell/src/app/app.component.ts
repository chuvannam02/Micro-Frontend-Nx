import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CartStore } from '@shop/cart-state';

@Component({
  selector: 'shop-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  constructor(readonly cart: CartStore) {}
}
