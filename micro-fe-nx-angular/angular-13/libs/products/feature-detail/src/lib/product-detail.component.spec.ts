import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { CartStore } from '@shop/cart-state';
import { of } from 'rxjs';
import { ProductDetailComponent } from './product-detail.component';
import { ProductsFeatureDetailModule } from './products-feature-detail.module';

function render(id: string): HTMLElement {
  TestBed.configureTestingModule({
    imports: [RouterTestingModule, ProductsFeatureDetailModule],
  });
  // Chỉ thay paramMap, giữ nguyên phần còn lại vì routerLink cũng dùng ActivatedRoute.
  jest
    .spyOn(TestBed.inject(ActivatedRoute), 'paramMap', 'get')
    .mockReturnValue(of(convertToParamMap({ id })));
  const fixture = TestBed.createComponent(ProductDetailComponent);
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('ProductDetailComponent', () => {
  it('thêm đúng sản phẩm vào giỏ', () => {
    const page = render('2');
    expect(page.querySelector('h2')?.textContent).toBe('Chuột');

    const add = jest.spyOn(TestBed.inject(CartStore), 'add');
    page.querySelector('button')?.click();
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ id: '2' }));
  });

  it('báo khi không có sản phẩm', () => {
    expect(render('99').textContent).toContain('Không tìm thấy sản phẩm.');
  });
});
