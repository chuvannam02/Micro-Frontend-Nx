import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ProductService } from './product.service';

describe('ProductService', () => {
  it('đổi id thì đổi sản phẩm, không có thì trả về undefined', () => {
    const id = signal('2');
    const product = TestBed.inject(ProductService).byId(id);
    expect(product()?.name).toBe('Chuột');
    id.set('99');
    expect(product()).toBeUndefined();
  });
});
