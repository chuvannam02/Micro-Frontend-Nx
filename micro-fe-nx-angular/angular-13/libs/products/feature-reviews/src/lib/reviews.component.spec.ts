import { Component, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { ReviewsComponent } from './reviews.component';

@Component({ template: '<router-outlet></router-outlet>' })
class HostComponent {}

async function render(id: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    declarations: [HostComponent, ReviewsComponent],
    imports: [
      RouterTestingModule.withRoutes([
        { path: 'products/:id/reviews', component: ReviewsComponent },
      ]),
    ],
  });
  const fixture = TestBed.createComponent(HostComponent);
  await TestBed.inject(NgZone).run(() =>
    TestBed.inject(Router).navigateByUrl(`/products/${id}/reviews`)
  );
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('ReviewsComponent', () => {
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
