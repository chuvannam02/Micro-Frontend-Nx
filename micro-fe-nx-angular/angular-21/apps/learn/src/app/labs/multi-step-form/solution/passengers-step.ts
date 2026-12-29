import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MAX_PASSENGERS, Passenger, emptyPassenger } from '../types';
import { FieldError } from './field-error';

@Component({
  selector: 'app-passengers-step',
  imports: [FieldError, FormField],
  template: `
    @for (passenger of passengers(); track passenger) {
      <fieldset data-testid="passenger">
        <legend>Hành khách {{ $index + 1 }}</legend>
        <label>
          Họ tên
          <input
            [formField]="passenger.name"
            [attr.aria-describedby]="'name-error-' + $index"
          />
        </label>
        <app-field-error
          [id]="'name-error-' + $index"
          [field]="passenger.name"
        />

        <label>
          Loại vé
          <select [formField]="passenger.ticket">
            <option value="adult">Người lớn</option>
            <option value="child">Trẻ em</option>
          </select>
        </label>

        <button
          type="button"
          [attr.aria-label]="'Xoá hành khách ' + ($index + 1)"
          [disabled]="passengers().length === 1"
          (click)="remove($index)"
        >
          Xoá
        </button>
      </fieldset>
    }
    <app-field-error [field]="passengers()" />

    <button
      type="button"
      [disabled]="passengers().length >= maxPassengers"
      (click)="add()"
    >
      Thêm hành khách
    </button>
  `,
  styles: `
    input,
    select {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassengersStep {
  readonly passengers = input.required<FieldTree<Passenger[]>>();

  protected readonly maxPassengers = MAX_PASSENGERS;

  protected add(): void {
    this.passengers()().value.update((list) => [...list, emptyPassenger()]);
  }

  protected remove(index: number): void {
    this.passengers()().value.update((list) =>
      list.filter((_, position) => position !== index),
    );
  }
}
