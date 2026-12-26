import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { OrderStore } from './order.store';

const book = { id: '1', name: 'Sách', price: 100 };
const pen = { id: '2', name: 'Bút', price: 20 };

describe('OrderStore', () => {
  it('đánh số đơn và tính tổng tiền', async () => {
    const store = TestBed.inject(OrderStore);
    store.place([
      { product: book, quantity: 2 },
      { product: pen, quantity: 1 },
    ]);
    store.place([{ product: pen, quantity: 3 }]);

    const orders = await firstValueFrom(store.orders$);
    expect(orders.map(({ id, total }) => [id, total])).toEqual([
      [1, 220],
      [2, 60],
    ]);
  });
});
