import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs/operators';

const REVIEWS: Record<string, { author: string; text: string }[]> = {
  '1': [
    { author: 'An', text: 'Gõ êm, pin tốt.' },
    { author: 'Bình', text: 'Đáng tiền.' },
  ],
  '2': [{ author: 'Chi', text: 'Nhẹ, dễ mang theo.' }],
};

@Component({
  selector: 'shop-reviews',
  template: `
    <ng-container *ngIf="vm$ | async as vm">
      <h2>Đánh giá sản phẩm #{{ vm.id }}</h2>
      <ul>
        <li *ngFor="let review of vm.reviews; trackBy: trackByAuthor">
          <strong>{{ review.author }}:</strong> {{ review.text }}
        </li>
        <li *ngIf="vm.reviews.length === 0">Chưa có đánh giá.</li>
      </ul>
      <a routerLink="../..">Quay lại danh sách</a>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsComponent {
  readonly vm$ = this.route.paramMap.pipe(
    map((params) => {
      const id = params.get('id') ?? '';
      return { id, reviews: REVIEWS[id] ?? [] };
    })
  );

  constructor(private readonly route: ActivatedRoute) {}

  trackByAuthor(_index: number, review: { author: string }): string {
    return review.author;
  }
}
