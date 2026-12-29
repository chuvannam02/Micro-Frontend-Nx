import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { Trip } from '../types';

/** Chặng 1 và 3: bước Chuyến đi. */
@Component({
  selector: 'app-trip-step',
  template: `<p>Bước Chuyến đi chưa làm.</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripStep {
  readonly trip = input.required<FieldTree<Trip>>();
}
