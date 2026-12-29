import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { PLACES, Trip } from '../types';
import { FieldError } from './field-error';

@Component({
  selector: 'app-trip-step',
  imports: [FieldError, FormField],
  template: `
    <label>
      Điểm đi
      <select [formField]="trip().from" aria-describedby="from-error">
        <option value="">Chọn nơi đi</option>
        @for (place of places; track place) {
          <option [value]="place">{{ place }}</option>
        }
      </select>
    </label>
    <app-field-error id="from-error" [field]="trip().from" />

    <label>
      Điểm đến
      <select [formField]="trip().to" aria-describedby="to-error">
        <option value="">Chọn nơi đến</option>
        @for (place of places; track place) {
          <option [value]="place">{{ place }}</option>
        }
      </select>
    </label>
    <app-field-error id="to-error" [field]="trip().to" />

    <label>
      Ngày đi
      <input
        type="date"
        [formField]="trip().departDate"
        aria-describedby="depart-error"
      />
    </label>
    <app-field-error id="depart-error" [field]="trip().departDate" />

    <label>
      <input type="checkbox" [formField]="trip().roundTrip" />
      Khứ hồi
    </label>

    @if (!trip().returnDate().hidden()) {
      <label>
        Ngày về
        <input
          type="date"
          [formField]="trip().returnDate"
          aria-describedby="return-error"
        />
      </label>
      <app-field-error id="return-error" [field]="trip().returnDate" />
    }
  `,
  styles: `
    select,
    input[type='date'] {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripStep {
  readonly trip = input.required<FieldTree<Trip>>();

  protected readonly places = PLACES;
}
