import { Booking } from '../types';

/** Khác với khoá của bản mẫu, để hai bên không dùng chung bản nháp. */
export const DRAFT_KEY = 'learn.multi-step-form.my-work';

/** Chặng 4: bản nháp đã lưu, hoặc đơn trống nếu không có bản nào dùng được. */
export const loadDraft: () => Booking = () => {
  throw new Error('Chặng 4 chưa làm');
};

/** Chặng 4. */
export const saveDraft: (booking: Booking) => void = () => {
  throw new Error('Chặng 4 chưa làm');
};

/** Chặng 5. */
export const clearDraft: () => void = () => {
  throw new Error('Chặng 5 chưa làm');
};
