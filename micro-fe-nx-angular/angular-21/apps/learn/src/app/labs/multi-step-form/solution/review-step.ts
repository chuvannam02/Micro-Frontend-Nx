import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Booking } from '../types';

/** Chỉ đọc dữ liệu, nên nhận giá trị của đơn thay vì cả form. */
@Component({
  selector: 'app-review-step',
  imports: [DatePipe],
  template: `
    @let trip = booking().trip;
    <dl>
      <dt>Điểm đi</dt>
      <dd>{{ trip.from }}</dd>
      <dt>Điểm đến</dt>
      <dd>{{ trip.to }}</dd>
      <dt>Ngày đi</dt>
      <dd>{{ trip.departDate | date: 'dd/MM/yyyy' }}</dd>
      @if (trip.roundTrip) {
        <dt>Ngày về</dt>
        <dd>{{ trip.returnDate | date: 'dd/MM/yyyy' }}</dd>
      }
      <dt>Hành khách</dt>
      @for (passenger of booking().passengers; track passenger) {
        <dd>
          {{ passenger.name }} ({{
            passenger.ticket === 'adult' ? 'người lớn' : 'trẻ em'
          }})
        </dd>
      }
      <dt>Email</dt>
      <dd>{{ booking().contact.email }}</dd>
      <dt>Số điện thoại</dt>
      <dd>{{ booking().contact.phone }}</dd>
    </dl>
  `,
  styles: `
    dt {
      color: var(--muted);
    }

    dd {
      margin: 0 0 8px;
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewStep {
  readonly booking = input.required<Booking>();
}
