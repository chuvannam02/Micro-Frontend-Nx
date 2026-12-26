import { Injectable, Signal, computed, signal } from '@angular/core';
import { Product } from '@shop/cart-state';

/** Dữ liệu sản phẩm, dùng chung cho trang danh sách và trang chi tiết. */
@Injectable({ providedIn: 'root' })
export class ProductService {
  // Thực tế: tải từ API rồi set vào signal.
  readonly products = signal<Product[]>([
    { id: '1', name: 'Bàn phím', price: 900000 },
    { id: '2', name: 'Chuột', price: 350000 },
    { id: '3', name: 'Tai nghe', price: 1200000 },
  ]).asReadonly();

  /** Nhận signal, trả signal: `id` trên URL đổi thì sản phẩm đổi theo. */
  byId(id: Signal<string>): Signal<Product | undefined> {
    return computed(() =>
      this.products().find((product) => product.id === id()),
    );
  }
}
