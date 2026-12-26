import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartStore } from '@shop/cart-state';
import { ProductDetail } from './product-detail';

async function render(id: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(ProductDetail);
  fixture.componentRef.setInput('id', id);
  await fixture.whenStable();
  return fixture.nativeElement;
}

describe('ProductDetail', () => {
  it('thêm đúng sản phẩm vào giỏ', async () => {
    const page = await render('2');
    expect(page.querySelector('h2')?.textContent).toBe('Chuột');

    page.querySelector('button')?.click();
    expect(TestBed.inject(CartStore).items()[0].product.id).toBe('2');
  });

  it('báo khi không có sản phẩm', async () => {
    const page = await render('99');
    expect(page.textContent).toContain('Không tìm thấy sản phẩm.');
  });
});
