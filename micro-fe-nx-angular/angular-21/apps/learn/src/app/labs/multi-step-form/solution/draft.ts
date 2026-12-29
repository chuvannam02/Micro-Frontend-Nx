import { Booking, PLACES, PRICES, emptyBooking } from '../types';

export const DRAFT_KEY = 'learn.multi-step-form.solution';

/** Bản nháp đã lưu, hoặc đơn trống nếu không có bản nào dùng được. */
export function loadDraft(): Booking {
  try {
    const draft: unknown = JSON.parse(
      localStorage.getItem(DRAFT_KEY) ?? 'null',
    );
    if (isBooking(draft)) return draft;
  } catch {
    // Không phải JSON thì coi như không có nháp.
  }
  return emptyBooking();
}

export function saveDraft(booking: Booking): void {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(booking));
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}

/** TypeScript không kiểm tra dữ liệu lúc chạy, nên phải tự kiểm tra. */
function isBooking(value: unknown): value is Booking {
  return (
    sameShape(value, emptyBooking()) &&
    [value.trip.from, value.trip.to].every(
      (place) => place === '' || PLACES.includes(place),
    ) &&
    value.passengers.every(({ ticket }) => ticket in PRICES)
  );
}

/** Có đủ mọi trường như `sample`, và trường nào cũng cùng kiểu. */
function sameShape<T>(value: unknown, sample: T): value is T {
  if (Array.isArray(sample))
    return (
      Array.isArray(value) && value.every((item) => sameShape(item, sample[0]))
    );
  if (typeof sample === 'object' && sample !== null)
    return (
      typeof value === 'object' &&
      value !== null &&
      Object.entries(sample).every(([key, part]) =>
        sameShape(Reflect.get(value, key), part),
      )
    );
  return typeof value === typeof sample;
}
