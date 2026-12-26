import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ProductService } from './product.service';

describe('ProductService', () => {
  it('tìm sản phẩm theo id, không có thì trả về undefined', async () => {
    const service = TestBed.inject(ProductService);
    expect((await firstValueFrom(service.getById('2')))?.name).toBe('Chuột');
    expect(await firstValueFrom(service.getById('99'))).toBeUndefined();
  });
});
