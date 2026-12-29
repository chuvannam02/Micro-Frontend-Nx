import { SchemaFn } from '@angular/forms/signals';
import { Booking } from '../types';

/** Chặng 1, 2 và 3: mọi quy tắc của đơn. */
export const bookingRules: SchemaFn<Booking> = () => {
  throw new Error('Chặng 1 chưa làm');
};
