import { UploadItem } from '../types';

/** Chặng 1. Vì sao không nhận file này. Trả về `undefined` nếu nhận được. */
export const reasonToRefuse: (
  file: File,
  items: readonly UploadItem[],
) => string | undefined = () => {
  throw new Error('Chặng 1 chưa làm');
};
