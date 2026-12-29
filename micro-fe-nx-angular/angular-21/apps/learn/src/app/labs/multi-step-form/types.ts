import { InjectionToken, Type } from '@angular/core';

/** Các nơi có bến xe, dùng cho cả điểm đi và điểm đến. */
export const PLACES: readonly string[] = [
  'Hà Nội',
  'Hải Phòng',
  'Vinh',
  'Huế',
  'Đà Nẵng',
  'Nha Trang',
  'Đà Lạt',
  'Cần Thơ',
];

export type TicketType = 'adult' | 'child';

/** Giá vé của một người cho một lượt. Khứ hồi tính hai lượt. */
export const PRICES: Record<TicketType, number> = {
  adult: 350_000,
  child: 250_000,
};

export const MAX_PASSENGERS = 5;

export interface Trip {
  /** Một nơi trong `PLACES`. Trống khi chưa chọn. */
  from: string;
  to: string;
  /** Dạng `YYYY-MM-DD`, giống giá trị của `<input type="date">`. */
  departDate: string;
  roundTrip: boolean;
  /** Chỉ có nghĩa khi `roundTrip` là `true`. */
  returnDate: string;
}

export interface Passenger {
  name: string;
  ticket: TicketType;
}

export interface Contact {
  email: string;
  phone: string;
}

/** Cả đơn đặt vé. Mỗi khoá là dữ liệu của một bước. */
export interface Booking {
  trip: Trip;
  passengers: Passenger[];
  contact: Contact;
}

/** Mỗi lần gọi tạo một object mới, để các hành khách không dùng chung dữ liệu. */
export function emptyPassenger(): Passenger {
  return { name: '', ticket: 'adult' };
}

/** Đơn lúc mới mở trang: chưa điền gì, có sẵn chỗ cho một hành khách. */
export function emptyBooking(): Booking {
  return {
    trip: {
      from: '',
      to: '',
      departDate: '',
      roundTrip: false,
      returnDate: '',
    },
    passengers: [emptyPassenger()],
    contact: { email: '', phone: '' },
  };
}

/** Các câu báo lỗi. Test tìm đúng những câu này. */
export const MESSAGES = {
  fromRequired: 'Hãy chọn điểm đi.',
  toRequired: 'Hãy chọn điểm đến.',
  samePlace: 'Điểm đến phải khác điểm đi.',
  departRequired: 'Hãy chọn ngày đi.',
  departInPast: 'Ngày đi không được ở trong quá khứ.',
  returnRequired: 'Hãy chọn ngày về.',
  returnTooEarly: 'Ngày về không được trước ngày đi.',
  nameRequired: 'Hãy nhập họ tên.',
  noAdult: 'Phải có ít nhất một người lớn.',
  emailRequired: 'Hãy nhập email.',
  emailFormat: 'Email chưa đúng dạng.',
  phoneRequired: 'Hãy nhập số điện thoại.',
  phoneFormat: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.',
};

/**
 * Ngày hôm nay, dạng `YYYY-MM-DD`. Test thay token này để ngày không đổi.
 * Không dùng `toISOString()` vì đó là giờ UTC: ở Việt Nam, trước 7 giờ sáng
 * nó vẫn trả về ngày hôm qua.
 */
export const TODAY = new InjectionToken<string>('TODAY', {
  factory: () => new Date().toLocaleDateString('sv-SE'),
});

/** Những gì `solution/index.ts` và `my-work/index.ts` phải export. */
export interface MultiStepFormWork {
  MultiStepForm: Type<unknown>;
  /** Khoá của bản nháp trong `localStorage`. */
  DRAFT_KEY: string;
}
