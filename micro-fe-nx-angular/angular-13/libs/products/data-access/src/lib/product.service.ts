import { Injectable } from '@angular/core';
import { Product } from '@shop/cart-state';
import { Observable, of } from 'rxjs';

const PRODUCTS: Product[] = [
  { id: '1', name: 'Bàn phím', price: 900000 },
  { id: '2', name: 'Chuột', price: 350000 },
  { id: '3', name: 'Tai nghe', price: 1200000 },
];

/** Dữ liệu sản phẩm, dùng chung cho trang danh sách và trang chi tiết. */
@Injectable({ providedIn: 'root' })
export class ProductService {
  getAll(): Observable<Product[]> {
    return of(PRODUCTS); // thực tế: this.http.get<Product[]>('/api/products')
  }

  getById(id: string): Observable<Product | undefined> {
    return of(PRODUCTS.find((product) => product.id === id));
  }
}
