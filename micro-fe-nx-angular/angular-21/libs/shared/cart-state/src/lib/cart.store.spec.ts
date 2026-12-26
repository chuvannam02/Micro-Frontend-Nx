import { TestBed } from '@angular/core/testing';
import { CartStore } from './cart.store';

const book = { id: '1', name: 'Sách', price: 100 };
const pen = { id: '2', name: 'Bút', price: 20 };

describe('CartStore', () => {
  let store: CartStore;

  beforeEach(() => {
    store = TestBed.inject(CartStore);
  });

  it('bắt đầu rỗng', () => {
    expect(store.count()).toBe(0);
    expect(store.total()).toBe(0);
  });

  it('cộng dồn số lượng khi thêm cùng một sản phẩm', () => {
    store.add(book);
    store.add(book);
    store.add(pen);

    expect(store.items().length).toBe(2);
    expect(store.count()).toBe(3);
    expect(store.total()).toBe(220);
  });

  it('xoá sản phẩm khỏi giỏ', () => {
    store.add(book);
    store.add(pen);
    store.remove('1');

    expect(store.count()).toBe(1);
    expect(store.total()).toBe(20);
  });

  it('xoá hết giỏ sau khi đặt hàng', () => {
    store.add(book);
    store.clear();

    expect(store.items()).toEqual([]);
  });
});
