import { Injectable, inject, signal } from '@angular/core';
import { Card, ColumnId } from '../types';
import { BoardStore } from './board.store';

/** Ngay trước thẻ `beforeId`, hoặc cuối cột nếu không có `beforeId`. */
interface Place {
  column: ColumnId;
  beforeId?: string;
}

/** Lần kéo thả đang diễn ra trên bảng. */
@Injectable()
export class DragDrop {
  private readonly store = inject(BoardStore);

  /** null nghĩa là không kéo gì, hoặc thứ đang kéo không phải thẻ. */
  private cardId: string | null = null;

  /** Chỗ thẻ sẽ nằm nếu thả ngay lúc này. */
  private readonly target = signal<Place | null>(null);

  isTarget(column: ColumnId, beforeId?: string): boolean {
    const target = this.target();
    return target?.column === column && target.beforeId === beforeId;
  }

  start(event: DragEvent, card: Card): void {
    // Kéo đoạn chữ bôi đen trong thẻ cũng tạo dragstart, nhưng từ bên trong.
    if (event.target !== event.currentTarget) return;
    this.cardId = card.id;
    // Firefox chỉ bắt đầu kéo khi có dữ liệu. jsdom thì không có dataTransfer.
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', card.title);
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  /** Sự kiện đi từ trong ra ngoài, nên thẻ được hỏi trước cột chứa nó. */
  over(event: DragEvent, column: ColumnId, beforeId?: string): void {
    if (!this.cardId || !this.store.hasRoom(this.cardId, column)) return;
    event.preventDefault(); // báo cho trình duyệt là thả được ở đây
    event.stopPropagation(); // thẻ đã nhận thì cột không nhận nữa
    this.target.set({ column, beforeId });
  }

  /** dragleave cũng chạy khi con trỏ đi giữa các phần tử bên trong cột. */
  leave(event: DragEvent): void {
    const column = event.currentTarget as Element;
    if (!column.contains(event.relatedTarget as Node | null)) {
      this.target.set(null);
    }
  }

  drop(event: DragEvent): void {
    const target = this.target();
    if (!this.cardId || !target) return;
    event.preventDefault(); // nếu không, trình duyệt có thể mở thứ vừa thả
    this.store.move(this.cardId, target.column, target.beforeId);
    // Không đợi dragend: thẻ sang cột khác thì phần tử cũ đã bị xoá.
    this.end();
  }

  end(): void {
    this.cardId = null;
    this.target.set(null);
  }
}
