import { Signal, Type } from '@angular/core';

export interface Product {
  id: number;
  name: string;
  /** Đơn vị: đồng. */
  price: number;
  favorite: boolean;
}

/** Câu trả lời của `GET /api/products`. */
export interface ProductPage {
  /** Sản phẩm của trang đang hỏi, nhiều nhất `PAGE_SIZE`. */
  items: Product[];
  /** Số sản phẩm khớp với `q`, tính trên mọi trang. */
  total: number;
}

export const PAGE_SIZE = 8;

export type Sort = 'name' | 'price' | '-price';

/** Các cách sắp xếp mà server hiểu, kèm chữ hiện trong ô `Sắp xếp`. */
export const SORT_OPTIONS: readonly { value: Sort; label: string }[] = [
  { value: 'name', label: 'Tên A đến Z' },
  { value: 'price', label: 'Giá thấp đến cao' },
  { value: '-price', label: 'Giá cao đến thấp' },
];

/** Chặng 5: trạng thái yêu thích của các sản phẩm. */
export interface FavoriteStore {
  /** Trạng thái cần hiện trên nút của sản phẩm này. */
  isFavorite(product: Product): boolean;
  /** Người dùng vừa bấm nút của sản phẩm này. */
  toggle(product: Product): void;
  /** Tên các sản phẩm mà server từ chối lưu. */
  readonly notSaved: Signal<readonly string[]>;
}

/** Những gì `solution/index.ts` và `my-work/index.ts` phải export. */
export interface ProductTableWork {
  ProductTable: Type<unknown>;
}
