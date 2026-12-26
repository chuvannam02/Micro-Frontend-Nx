import { Signal } from '@angular/core';

/** Bài 1 (signal): bộ đếm không vượt quá min và max. */
export type CreateCounter = (
  min: number,
  max: number,
) => { count: Signal<number>; increase(): void; decrease(): void };

/** Bài 2 (computed): tóm tắt giỏ hàng, luôn khớp với items. */
export type CartSummary = (
  items: Signal<{ price: number; quantity: number }[]>,
) => { total: Signal<number>; isEmpty: Signal<boolean> };

/** Bài 3 (linkedSignal): đổi pageSize thì page tự về 1. */
export type CreatePager = (pageSize: Signal<number>) => {
  page: Signal<number>;
  goTo(page: number): void;
};

/** Bài 4 (effect, untracked): chỉ ghi log khi query đổi, không ghi khi user đổi. */
export type LogSearches = (
  query: Signal<string>,
  user: Signal<string>,
  log: (line: string) => void,
) => void;

/** Bài 5 (tổng hợp): kho việc cần làm, không cho bên ngoài sửa trực tiếp. */
export type CreateTodoStore = () => {
  todos: Signal<readonly { title: string; done: boolean }[]>;
  remaining: Signal<number>;
  add(title: string): void;
  toggle(index: number): void;
};
