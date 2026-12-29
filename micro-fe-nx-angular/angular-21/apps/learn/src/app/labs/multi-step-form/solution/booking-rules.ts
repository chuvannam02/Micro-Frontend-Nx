import { inject } from '@angular/core';
import {
  SchemaFn,
  applyEach,
  email,
  hidden,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { Booking, MESSAGES, TODAY } from '../types';

/** Mọi quy tắc của đơn. `form()` chạy hàm này trong injection context. */
export const bookingRules: SchemaFn<Booking> = ({
  trip,
  passengers,
  contact,
}) => {
  const today = inject(TODAY);

  required(trip.from, { message: MESSAGES.fromRequired });
  required(trip.to, { message: MESSAGES.toRequired });
  validate(trip.to, ({ value, valueOf }) =>
    value() && value() === valueOf(trip.from)
      ? { kind: 'samePlace', message: MESSAGES.samePlace }
      : undefined,
  );

  // Ngày dạng YYYY-MM-DD so sánh được như chuỗi.
  required(trip.departDate, { message: MESSAGES.departRequired });
  validate(trip.departDate, ({ value }) =>
    value() && value() < today
      ? { kind: 'departInPast', message: MESSAGES.departInPast }
      : undefined,
  );

  // Ô ẩn không bị kiểm tra, nên ngày về cũ không chặn chuyến một chiều.
  hidden(trip.returnDate, ({ valueOf }) => !valueOf(trip.roundTrip));
  required(trip.returnDate, { message: MESSAGES.returnRequired });
  validate(trip.returnDate, ({ value, valueOf }) =>
    value() && value() < valueOf(trip.departDate)
      ? { kind: 'returnTooEarly', message: MESSAGES.returnTooEarly }
      : undefined,
  );

  applyEach(passengers, (passenger) => {
    required(passenger.name, { message: MESSAGES.nameRequired });
  });
  validate(passengers, ({ value }) =>
    value().some(({ ticket }) => ticket === 'adult')
      ? undefined
      : { kind: 'noAdult', message: MESSAGES.noAdult },
  );

  required(contact.email, { message: MESSAGES.emailRequired });
  email(contact.email, { message: MESSAGES.emailFormat });
  required(contact.phone, { message: MESSAGES.phoneRequired });
  pattern(contact.phone, /^0\d{9}$/, { message: MESSAGES.phoneFormat });
};
