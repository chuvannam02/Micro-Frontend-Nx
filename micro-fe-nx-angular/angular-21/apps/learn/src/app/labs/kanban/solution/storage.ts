import { COLUMNS, Card, SAMPLE_CARDS } from '../types';

export const STORAGE_KEY = 'learn.kanban.solution';

/** Dữ liệu đã lưu có thể do phiên bản cũ ghi, nên không tin vào kiểu của nó. */
function isCard(value: unknown): value is Card {
  const { id, title, column } = (value ?? {}) as Partial<Card>;
  return (
    typeof id === 'string' &&
    typeof title === 'string' &&
    COLUMNS.some((item) => item.id === column)
  );
}

export function saveCards(cards: Card[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

/** Đọc bảng đã lưu. Chưa lưu gì hoặc dữ liệu không dùng được thì lấy thẻ mẫu. */
export function loadCards(): Card[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (Array.isArray(saved) && saved.every(isCard)) return saved;
  } catch {
    // Không phải JSON.
  }
  return [...SAMPLE_CARDS];
}
