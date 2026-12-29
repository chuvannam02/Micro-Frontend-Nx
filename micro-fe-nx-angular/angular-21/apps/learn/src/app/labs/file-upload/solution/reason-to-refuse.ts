import { ACCEPTED_TYPES, MAX_SIZE, REASONS, UploadItem } from '../types';

/** Mỗi lần chọn, trình duyệt tạo một `File` mới, nên không so bằng `===` được. */
const isSameFile = (a: File, b: File): boolean =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Vì sao không nhận file này. Trả về `undefined` nếu nhận được. */
export function reasonToRefuse(
  file: File,
  items: readonly UploadItem[],
): string | undefined {
  if (!ACCEPTED_TYPES.includes(file.type)) return REASONS.type;
  if (file.size > MAX_SIZE) return REASONS.size;
  if (items.some((item) => isSameFile(item.file, file)))
    return REASONS.duplicate;
  return undefined;
}
