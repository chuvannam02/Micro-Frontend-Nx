import {
  Injectable,
  WritableSignal,
  computed,
  effect,
  signal,
} from '@angular/core';
import { BoardStoreContract, COLUMNS, Card, Column, ColumnId } from '../types';
import { loadCards, saveCards } from './storage';

@Injectable({ providedIn: 'root' })
export class BoardStore implements BoardStoreContract {
  /** Nguồn duy nhất: thẻ của cả bảng. Cột và số đếm đều tính ra từ đây. */
  private readonly cards = signal(loadCards());

  // Mỗi phần tử là cả danh sách thẻ ở một thời điểm, mới nhất nằm cuối.
  private readonly past = signal<Card[][]>([]);
  private readonly future = signal<Card[][]>([]);

  readonly columns = computed<Column[]>(() =>
    COLUMNS.map((column) => ({ ...column, cards: this.cardsIn(column.id) })),
  );
  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);

  constructor() {
    effect(() => saveCards(this.cards()));
  }

  add(title: string): boolean {
    const text = title.trim();
    if (!text) return false;
    const card: Card = { id: crypto.randomUUID(), title: text, column: 'todo' };
    this.commit([...this.cards(), card]);
    return true;
  }

  remove(id: string): void {
    const rest = this.cards().filter((card) => card.id !== id);
    if (rest.length < this.cards().length) this.commit(rest);
  }

  move(id: string, column: ColumnId, beforeId?: string): boolean {
    const card = this.cards().find((item) => item.id === id);
    if (!card || id === beforeId || !this.hasRoom(id, column)) return false;

    const current = this.cardsIn(column);
    const others = current.filter((item) => item.id !== id);
    const found = others.findIndex((item) => item.id === beforeId);
    const index = found < 0 ? others.length : found;
    // So vị trí trong cột. Vị trí trong cả mảng không nói lên điều gì.
    if (current.indexOf(card) === index) return false;

    this.commit([
      ...this.cards().filter(
        (item) => item.column !== column && item.id !== id,
      ),
      ...others.slice(0, index),
      { ...card, column },
      ...others.slice(index),
    ]);
    return true;
  }

  /** Cột còn nhận thẻ này không. Thẻ có sẵn trong cột thì luôn đổi chỗ được. */
  hasRoom(id: string, column: ColumnId): boolean {
    const limit = COLUMNS.find((item) => item.id === column)?.limit ?? Infinity;
    const cards = this.cardsIn(column);
    return cards.length < limit || cards.some((card) => card.id === id);
  }

  undo(): void {
    this.travel(this.past, this.future);
  }

  redo(): void {
    this.travel(this.future, this.past);
  }

  private cardsIn(column: ColumnId): Card[] {
    return this.cards().filter((card) => card.column === column);
  }

  /** Mọi hành động đều ghi qua đây, nên hành động nào cũng hoàn tác được. */
  private commit(cards: Card[]): void {
    this.past.update((steps) => [...steps, this.cards()]);
    this.future.set([]);
    this.cards.set(cards);
  }

  /** Lấy bước mới nhất của `from` làm hiện tại, cất hiện tại vào `to`. */
  private travel(
    from: WritableSignal<Card[][]>,
    to: WritableSignal<Card[][]>,
  ): void {
    const cards = from().at(-1);
    if (!cards) return;
    from.update((steps) => steps.slice(0, -1));
    to.update((steps) => [...steps, this.cards()]);
    this.cards.set(cards);
  }
}
