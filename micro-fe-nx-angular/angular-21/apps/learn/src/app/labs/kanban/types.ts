import { Signal } from '@angular/core';

export type ColumnId = 'todo' | 'doing' | 'done';

export interface Card {
  id: string;
  title: string;
  /** Các thẻ cùng cột xếp theo đúng thứ tự của chúng trong mảng. */
  column: ColumnId;
}

export interface Column {
  id: ColumnId;
  title: string;
  /** Số thẻ tối đa. Không có thì không giới hạn. */
  limit?: number;
  cards: Card[];
}

/** Các cột, theo thứ tự từ trái sang phải. */
export const COLUMNS: readonly Omit<Column, 'cards'>[] = [
  { id: 'todo', title: 'Cần làm' },
  { id: 'doing', title: 'Đang làm', limit: 3 },
  { id: 'done', title: 'Xong' },
];

/** Các thẻ có sẵn khi mở bảng lần đầu. */
export const SAMPLE_CARDS: readonly Card[] = [
  { id: 'c1', title: 'Cho khách huỷ đơn chưa giao', column: 'todo' },
  { id: 'c2', title: 'Nén ảnh ở trang sản phẩm', column: 'todo' },
  { id: 'c3', title: 'Gửi email khi giao đơn xong', column: 'todo' },
  { id: 'c4', title: 'Sửa lỗi đơn hàng tính sai phí', column: 'doing' },
  { id: 'c5', title: 'Thêm bộ lọc theo giá', column: 'doing' },
  { id: 'c6', title: 'Đổi cổng thanh toán', column: 'done' },
];

/** Store của bảng. Giao diện chỉ đọc các signal và gọi các hàm này. */
export interface BoardStoreContract {
  /** Luôn đủ các cột của `COLUMNS` và đúng thứ tự, kể cả cột không có thẻ. */
  readonly columns: Signal<Column[]>;
  readonly canUndo: Signal<boolean>;
  readonly canRedo: Signal<boolean>;
  /** Thêm vào cuối cột `todo`. Trả về false nếu không thêm được. */
  add(title: string): boolean;
  remove(id: string): void;
  /**
   * Đưa thẻ tới ngay trước thẻ `beforeId` trong cột `column`. Không có
   * `beforeId`, hoặc thẻ đó không nằm trong cột, thì xuống cuối cột.
   * Trả về false nếu bảng không có gì thay đổi.
   */
  move(id: string, column: ColumnId, beforeId?: string): boolean;
  undo(): void;
  redo(): void;
}
