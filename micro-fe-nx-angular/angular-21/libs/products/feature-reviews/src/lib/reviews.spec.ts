import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Reviews } from './reviews';

async function render(id: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    imports: [Reviews],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(Reviews);
  fixture.componentRef.setInput('id', id);
  await fixture.whenStable();
  return fixture.nativeElement;
}

describe('Reviews', () => {
  it('hiển thị đánh giá của đúng sản phẩm', async () => {
    const el = await render('1');
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.textContent).toContain('Gõ êm');
  });

  it('báo khi chưa có đánh giá', async () => {
    const el = await render('999');
    expect(el.textContent).toContain('Chưa có đánh giá');
  });
});
