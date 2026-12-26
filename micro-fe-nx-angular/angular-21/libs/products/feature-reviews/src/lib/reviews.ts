import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';

const REVIEWS: Record<string, { author: string; text: string }[]> = {
  '1': [
    { author: 'An', text: 'Gõ êm, pin tốt.' },
    { author: 'Bình', text: 'Đáng tiền.' },
  ],
  '2': [{ author: 'Chi', text: 'Nhẹ, dễ mang theo.' }],
};

@Component({
  selector: 'lib-reviews',
  imports: [RouterLink],
  template: `
    <h2>Đánh giá sản phẩm #{{ id() }}</h2>
    <ul>
      @for (review of reviews(); track review.author) {
        <li>
          <strong>{{ review.author }}:</strong> {{ review.text }}
        </li>
      } @empty {
        <li>Chưa có đánh giá.</li>
      }
    </ul>
    <a routerLink="../..">Quay lại danh sách</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reviews {
  /** Lấy từ `:id` trên URL nhờ `withComponentInputBinding()` của router. */
  readonly id = input.required<string>();
  protected readonly reviews = computed(() => REVIEWS[this.id()] ?? []);
}
