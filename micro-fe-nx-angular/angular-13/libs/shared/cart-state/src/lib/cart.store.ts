import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { CartItem, Product } from './product.model';

/**
 * State dùng chung giữa shell, products và cart.
 * Chỉ có MỘT instance vì withModuleFederation() của Nx tự chia sẻ
 * các thư viện trong workspace dưới dạng singleton.
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);

  readonly items$ = this.itemsSubject.asObservable();
  readonly count$ = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.quantity, 0))
  );
  readonly total$ = this.items$.pipe(
    map((items) =>
      items.reduce((sum, item) => sum + item.quantity * item.product.price, 0)
    )
  );

  add(product: Product): void {
    const items = this.itemsSubject.value;
    this.itemsSubject.next(
      items.some((item) => item.product.id === product.id)
        ? items.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...items, { product, quantity: 1 }]
    );
  }

  remove(productId: string): void {
    this.itemsSubject.next(
      this.itemsSubject.value.filter((item) => item.product.id !== productId)
    );
  }

  clear(): void {
    this.itemsSubject.next([]);
  }
}
