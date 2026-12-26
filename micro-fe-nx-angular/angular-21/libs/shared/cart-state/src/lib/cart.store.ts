import { Injectable, computed, signal } from '@angular/core';
import { CartItem, Product } from './product.model';

/**
 * State dùng chung giữa shell, products và cart.
 * Chỉ có MỘT instance vì thư viện này nằm trong `sharedMappings`
 * của mọi file federation.config.mjs.
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _items = signal<CartItem[]>([]);

  readonly items = this._items.asReadonly();
  readonly count = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0),
  );
  readonly total = computed(() =>
    this._items().reduce(
      (sum, item) => sum + item.quantity * item.product.price,
      0,
    ),
  );

  add(product: Product): void {
    this._items.update((items) =>
      items.some((item) => item.product.id === product.id)
        ? items.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...items, { product, quantity: 1 }],
    );
  }

  remove(productId: string): void {
    this._items.update((items) =>
      items.filter((item) => item.product.id !== productId),
    );
  }

  clear(): void {
    this._items.set([]);
  }
}
