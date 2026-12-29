import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { Passenger } from '../types';

/** Chặng 2 và 3: bước Hành khách. */
@Component({
  selector: 'app-passengers-step',
  template: `<p>Bước Hành khách chưa làm.</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassengersStep {
  readonly passengers = input.required<FieldTree<Passenger[]>>();
}
