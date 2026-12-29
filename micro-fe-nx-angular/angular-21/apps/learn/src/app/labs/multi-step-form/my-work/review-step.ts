import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Booking } from '../types';

/** Chặng 2 và 3: bước Xem lại. */
@Component({
  selector: 'app-review-step',
  template: `<p>Bước Xem lại chưa làm.</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewStep {
  readonly booking = input.required<Booking>();
}
