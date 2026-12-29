import { Injectable } from '@angular/core';
import { Booking } from './types';

/** Server nhận đơn và trả về mã đặt vé, hoặc từ chối vì một ô. */
export type BookingResult =
  | { ok: true; code: string }
  | {
      ok: false;
      field: 'trip.departDate' | 'contact.email';
      message: string;
    };

/** Server giả, trả lời sau một giây. Test thay class này bằng bản khác. */
@Injectable({ providedIn: 'root' })
export class BookingApi {
  async book({ trip, contact }: Booking): Promise<BookingResult> {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (trip.departDate.endsWith('-20'))
      return {
        ok: false,
        field: 'trip.departDate',
        message: 'Ngày này đã hết vé. Hãy chọn ngày khác.',
      };
    if (contact.email === 'chan@example.com')
      return {
        ok: false,
        field: 'contact.email',
        message: 'Email này đang bị chặn. Hãy dùng email khác.',
      };
    return { ok: true, code: `VX${Date.now().toString().slice(-6)}` };
  }
}
